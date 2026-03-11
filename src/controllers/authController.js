import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { supabase } from "../config/database.js";

export const register = async (req,res)=>{
  try{

    const {name,email,password,role} = req.body;

    const hashed = await bcrypt.hash(password,10);

    const {data,error} = await supabase
      .from("usersf")
      .insert([{name,email,password:hashed,role:role || "user"}])
      .select();

    if(error) return res.status(400).json(error);

    res.json(data);

  }catch(err){
    res.status(500).json({message:"Server error"});
  }
};


export const login = async (req,res)=>{
  try{

    const {email,password} = req.body;

    const {data,error} = await supabase
      .from("usersf")
      .select("*")
      .eq("email",email)
      .single();

    if(error || !data) return res.status(401).json({message:"Invalid credentials"});

    const valid = await bcrypt.compare(password,data.password);

    if(!valid) return res.status(401).json({message:"Invalid credentials"});

    const token = jwt.sign(
      {
        id:data.id,
        role:data.role
      },
      process.env.JWT_SECRET,
      {expiresIn:"1d"}
    );

    res.json({token,user:data});

  }catch(err){
    res.status(500).json({message:"Server error"});
  }
};