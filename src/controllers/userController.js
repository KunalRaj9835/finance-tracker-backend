import { supabase } from "../config/database.js";

export const getUsers = async (req, res) => {
  const { data, error } = await supabase
    .from("usersf")
    .select("id,name,email,role,created_at");

  if (error) return res.status(400).json(error);
  res.json(data);
};

export const updateUser = async (req, res) => {
  const { id } = req.params;
  const { name, email, role } = req.body;

  if (!name || !email || !role) {
    return res.status(400).json({ message: "name, email and role are required" });
  }

  const validRoles = ["admin", "user", "read-only"];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  const { data, error } = await supabase
    .from("usersf")
    .update({ name, email, role })
    .eq("id", id)
    .select("id,name,email,role,created_at")
    .single();

  if (error) return res.status(400).json(error);
  if (!data) return res.status(404).json({ message: "User not found" });

  res.json(data);
};

export const deleteUser = async (req, res) => {
  const { id } = req.params;

  // Check user exists first
  const { data: existing } = await supabase
    .from("usersf")
    .select("id")
    .eq("id", id)
    .single();

  if (!existing) return res.status(404).json({ message: "User not found" });

  const { error } = await supabase
    .from("usersf")
    .delete()
    .eq("id", id);

  if (error) return res.status(400).json(error);

  res.json({ success: true, message: "User deleted" });
};