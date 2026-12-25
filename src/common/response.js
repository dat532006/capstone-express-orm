export const sendSuccess = (res, statusCode, message, data) => {
  res.status(statusCode).json({ statusCode, message, data });
};

export const sendError = (res, statusCode, message, errors) => {
  res.status(statusCode).json({ statusCode, message, ...(errors && { errors }) });
};
