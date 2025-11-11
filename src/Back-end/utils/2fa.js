const qrcode = require('qrcode');
const speakeasy = require('speakeasy');

function generate2FASecret(username) {
  const secret = speakeasy.generateSecret({
	name: `Ft_Transcendence (${username})`
  });
  return secret;
}

async function generate2FAQRCode(secret) {
	return await qrcode.toDataURL(secret.otpauth_url);
}

function verify2FAToken(secret, token) {
	return speakeasy.totp.verify({
		secret: secret,
		encoding: 'base32',
		token: token,
	});
}

module.exports = {
	generate2FASecret,
	generate2FAQRCode,
	verify2FAToken
};
