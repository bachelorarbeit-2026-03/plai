const format = (level, context, msg, data) => {
  const timestamp = new Date().toISOString();
  const dataStr = data ? (typeof data === 'object' ? JSON.stringify(data) : data) : '';
  return `[${timestamp}] [${level}] [${context}] ${msg} ${dataStr}`;
};

export const createLogger = (context) => ({
  info:  (msg, data) => console.log(format('INFO', context, msg, data)),
  warn:  (msg, data) => console.warn(format('WARN', context, msg, data)),
  error: (msg, data) => console.error(format('ERROR', context, msg, data)),
  debug: (msg, data) => process.env.NODE_ENV !== 'production' && console.log(format('DEBUG', context, msg, data))
});
