
const jwt = require('jsonwebtoken');

function requireAdmin(req, res, next) {
  const authorization = req.headers.authorization;

  if (
    !authorization ||
    !authorization.startsWith('Bearer ')
  ) {
    return res.status(401).json({
      success: false,
      message: 'Authentification requise.'
    });
  }

  const token = authorization.slice(7);

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Token manquant.'
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET non configuré.');

    return res.status(500).json({
      success: false,
      message: 'Erreur de configuration du serveur.'
    });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ['HS256'] }
    );

    if (
      typeof decoded !== 'object' ||
      decoded.role !== 'ADMIN' ||
      !Number.isInteger(decoded.userId)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Accès réservé aux administrateurs.'
      });
    }

    req.admin = {
      id: decoded.userId,
      role: decoded.role
    };

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Session invalide ou expirée.'
    });
  }
}

module.exports = requireAdmin;
