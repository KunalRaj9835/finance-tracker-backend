export const success = (res, data, message="success") => {
  res.status(200).json({
    success: true,
    message,
    data
  });
};

export const error = (res, message="error", code=500) => {
  res.status(code).json({
    success:false,
    message
  });
};