// Compatibility entry point for the original auth.js import path.
// The router now lives in routes/auth.js, with controller and middleware separated.
module.exports = require('./routes/auth');
