import jwt from "jsonwebtoken";

// Verify that the request contains a valid authentication token
export function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;

  // Check for the Bearer token format
  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  const token = authorization.slice(7);

  try {
    // Verify the token's signature and expiration
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    // Store the authenticated user's ID for subsequent routes
    req.userId = decoded.userId;

    next();
  } catch {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
}