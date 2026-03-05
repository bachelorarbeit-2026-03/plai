const format = (level, file, msg, data) => {
  const time = new Date().toISOString().split('T')[1].slice(0, -1); // HH:mm:ss.ms
  const name = typeof file === 'string' ? file.split('/').pop().split('?')[0] : 'Unknown';
  const dataStr = data ? (typeof data === 'object' ? JSON.stringify(data) : data) : '';
  return `[${time}] [${level}] [${name}] ${msg} ${dataStr}`;
};

export const createLogger = (source) => ({
  info:  (msg, data) => console.log(format('INFO', source, msg, data)),
  warn:  (msg, data) => console.warn(format('WARN', source, msg, data)),
  error: (msg, data) => console.error(format('ERROR', source, msg, data)),
  debug: (msg, data) => import.meta.env.MODE !== 'production' && console.log(format('DEBUG', source, msg, data))
});