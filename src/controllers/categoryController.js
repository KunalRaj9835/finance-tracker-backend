import { supabase } from "../config/database.js";
import { getCache, setCache } from "../config/redis.js";

export const getCategories = async (req, res) => {

  const cacheKey = "categories_v3";

  const cached = await getCache(cacheKey);
  if (cached) return res.json(cached);

  const { data, error } = await supabase
    .from("categoriesf")
    .select("*");

  if (error) return res.status(400).json(error);

  await setCache(cacheKey, data, 3600);

  res.json(data);
};