import { supabase } from "../config/database.js";
import { getCache,setCache } from "../config/redis.js";

export const getAnalytics = async (req,res)=>{

  const userId = req.user.id;

  const cacheKey = `analytics_${userId}`;

  const cached = await getCache(cacheKey);

  if(cached) return res.json(cached);

  const {data,error} = await supabase
    .from("transactionsf")
    .select("amount,type,created_at,category_id")
    .eq("user_id",userId);

  if(error) return res.status(400).json(error);

  const income = data
    .filter(t=>t.type==="income")
    .reduce((a,b)=>a+b.amount,0);

  const expense = data
    .filter(t=>t.type==="expense")
    .reduce((a,b)=>a+b.amount,0);

  const analytics = {
    income,
    expense,
    balance: income-expense,
    transactions:data.length
  };

  await setCache(cacheKey,analytics,900);

  res.json(analytics);
};