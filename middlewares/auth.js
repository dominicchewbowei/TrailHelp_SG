const jwt = require('jsonwebtoken');

// Verify the Bearer token before allowing access to protected routes.
function authenticateToken(req, res, next) {
  const match = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || '');

  if (!match) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not configured');
    return res.status(500).json({ error: 'Something went wrong' });
  }

  let payload;
  try {
    payload = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }

  if (
    !payload ||
    typeof payload.sub !== 'string' ||
    typeof payload.username !== 'string'
  ) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }

  req.user = { id: payload.sub, username: payload.username };
  next();
}

module.exports = { authenticateToken };
