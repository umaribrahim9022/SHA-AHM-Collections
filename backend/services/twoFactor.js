// services/twoFactorService.js
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';



// Generate secret and QR code
const generateTwoFactorSecret = async (email) => {
  const secret = speakeasy.generateSecret({
    name: `MyApp:${email}`
  });

  const qrCodeDataURL = await QRCode.toDataURL(secret.otpauth_url);

  return {
    secret: secret.base32,
    qrCode: qrCodeDataURL,
    otpauthUrl: secret.otpauth_url
  };
};

// Verify TOTP token
const verifyToken = (secret, token) => {
  return speakeasy.totp.verify({
    secret: secret,
    encoding: 'base32',
    token: token,
    window: 1 // Allows 30 seconds drift
  });
};

// Generate backup codes
const generateBackupCodes = () => {
  const crypto = require('crypto');
  return Array.from({ length: 10 }, () => 
    crypto.randomBytes(4).toString('hex').toUpperCase()
  );
};

module.exports = {
  generateTwoFactorSecret,
  verifyToken,
  generateBackupCodes
};