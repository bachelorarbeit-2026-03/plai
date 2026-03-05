export const Status = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_ERROR: 500,
};

export const sendSuccess = (res, data, statusCode = Status.OK) =>
  res.status(statusCode).json({
    success: true,
    ...data
  });

export const sendError = (res, statusCode, message, details = null) => {
  const response = {
    success: false,
    error: message
  };
  if (details) {
    response.details = details;
  }
  return res.status(statusCode).json(response);
};

export const errors = {
  badRequest: (res, message = 'Bad request') =>
    sendError(res, Status.BAD_REQUEST, message),

  notFound: (res, message = 'Resource not found') =>
    sendError(res, Status.NOT_FOUND, message),

  internalError: (res, message = 'Internal server error') =>
    sendError(res, Status.INTERNAL_ERROR, message),
};
