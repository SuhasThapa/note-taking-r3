import jwt from 'jsonwebtoken';

export const authenticationMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.log('No Bearer token found in Authorization header');
    return res.status(401).json({
      success: false,
      message: "No token provided. Access denied!",
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    if (!process.env.SECRET_KEY) {
      console.error("SECRET_KEY is missing in environment variables");
      return res.status(500).json({
        success: false,
        message: "Internal server error: Missing secret key",
      });
    }

    // Verify and decode token
    const decoded = jwt.verify(token, process.env.SECRET_KEY);

    // Attach user info from token payload to request object
    req.user = {
      _id: decoded.userId,
      name: decoded.name,
      email: decoded.email,
    };

    next();
  } catch (error) {
    console.error("Full Token Verification Error:", error);
    return res.status(401).json({
      success: false,
      message: error.name === "TokenExpiredError"
        ? "Unauthorized: Token has expired"
        : "Unauthorized: Invalid token",
    });
  }
};
