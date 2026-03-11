import { supabase } from "../config/database.js";
import { getCache, setCache, clearCache } from "../config/redis.js";

export const getTransactions = async (req, res) => {

  const requesterId = req.user.id;
  const requesterRole = req.user.role;

  // Admin and read-only can pass ?user=xxx to view another user's transactions
  const userId = ((requesterRole === "admin" || requesterRole === "read-only") && req.query.user)
    ? req.query.user
    : requesterId;

  const cacheKey = `transactions_${userId}`;

  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);

  const { data, error } = await supabase
    .from("transactionsf")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) return res.status(400).json(error);

  await setCache(cacheKey, data, 300);

  res.json(data);
};

export const addTransaction = async (req, res) => {

  const requesterRole = req.user.role;
  const requesterId = req.user.id;

  // Admin can add transactions on behalf of another user by passing user_id in body
  const ownerId = (requesterRole === "admin" && req.body.user_id)
    ? req.body.user_id
    : requesterId;

  const { amount, type, category_id, description } = req.body;

  const { data, error } = await supabase
    .from("transactionsf")
    .insert([
      {
        user_id: ownerId,
        amount,
        type,
        category_id,
        description
      }
    ])
    .select();

  if (error) return res.status(400).json(error);

  // Invalidate both transactions and analytics cache for the actual owner
  await clearCache(`transactions_${ownerId}`);
  await clearCache(`analytics_${ownerId}`);

  res.json(data);
};

export const updateTransaction = async (req, res) => {

  const { id } = req.params;
  const requesterId = req.user.id;
  const requesterRole = req.user.role;

  // First, look up the actual owner of this transaction
  // so we can clear the correct user's cache (important for admin edits)
  const { data: existing, error: lookupError } = await supabase
    .from("transactionsf")
    .select("user_id")
    .eq("id", id)
    .single();

  if (lookupError || !existing) {
    return res.status(404).json({ message: "Transaction not found" });
  }

  const ownerId = existing.user_id;

  // Admins can update any transaction; regular users only their own
  let query = supabase
    .from("transactionsf")
    .update(req.body)
    .eq("id", id);

  if (requesterRole !== "admin") {
    // Non-admins can only update their own transactions
    query = query.eq("user_id", requesterId);
  }

  const { data, error } = await query.select();

  if (error) return res.status(400).json(error);

  if (!data || data.length === 0) {
    return res.status(403).json({ message: "Forbidden or transaction not found" });
  }

  // Invalidate the actual owner's caches, not the requester's
  await clearCache(`transactions_${ownerId}`);
  await clearCache(`analytics_${ownerId}`);

  res.json(data);
};

export const deleteTransaction = async (req, res) => {

  const { id } = req.params;
  const requesterId = req.user.id;
  const requesterRole = req.user.role;

  // Look up the actual owner before deleting so we know whose cache to clear
  const { data: existing, error: lookupError } = await supabase
    .from("transactionsf")
    .select("user_id")
    .eq("id", id)
    .single();

  if (lookupError || !existing) {
    return res.status(404).json({ message: "Transaction not found" });
  }

  const ownerId = existing.user_id;

  // Admins can delete any transaction; regular users only their own
  let query = supabase
    .from("transactionsf")
    .delete()
    .eq("id", id);

  if (requesterRole !== "admin") {
    query = query.eq("user_id", requesterId);
  }

  const { error } = await query;

  if (error) return res.status(400).json(error);

  // Invalidate the actual owner's caches, not the requester's
  await clearCache(`transactions_${ownerId}`);
  await clearCache(`analytics_${ownerId}`);

  res.json({ message: "Deleted" });
};