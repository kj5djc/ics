'use strict';

const config = require('../../config');
const passkeyModel = require('./model');
const logger = require('../../logger');

let _webauthn;
async function loadWebAuthn() {
  if (!_webauthn) _webauthn = await import('@simplewebauthn/server');
  return _webauthn;
}

const { rpName, rpId, origin } = config.webauthn;

async function registerOptions(req, res, next) {
  try {
    const { generateRegistrationOptions } = await loadWebAuthn();
    const { userId, user } = req.session;
    const existing = await passkeyModel.findExistingByUserId(userId);

    const options = await generateRegistrationOptions({
      rpName,
      rpID: rpId,
      userID: new TextEncoder().encode(String(userId)),
      userName: user.email,
      userDisplayName: user.username,
      attestationType: 'none',
      excludeCredentials: existing.map(pk => ({ id: pk.id, transports: pk.transports || [] })),
      authenticatorSelection: { residentKey: 'preferred', userVerification: 'preferred' },
    });

    req.session.passkeyChallenge = options.challenge;
    res.json(options);
  } catch (err) {
    logger.error({ err }, 'Passkey register options error');
    next(err);
  }
}

async function registerVerify(req, res, next) {
  try {
    const { verifyRegistrationResponse } = await loadWebAuthn();
    const expectedChallenge = req.session.passkeyChallenge;
    if (!expectedChallenge) return res.status(400).json({ error: { message: 'No challenge found.' } });

    const verification = await verifyRegistrationResponse({
      response: req.body,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpId,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return res.status(400).json({ error: { message: 'Verification failed.' } });
    }

    const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
    await passkeyModel.create({
      id: credential.id,
      userId: req.session.userId,
      publicKey: Buffer.from(credential.publicKey),
      counter: credential.counter,
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      transports: credential.transports || [],
    });

    delete req.session.passkeyChallenge;
    logger.info({ userId: req.session.userId }, 'Passkey registered');
    res.json({ data: { verified: true } });
  } catch (err) {
    logger.error({ err }, 'Passkey register verify error');
    next(err);
  }
}

async function loginOptions(req, res, next) {
  try {
    const { generateAuthenticationOptions } = await loadWebAuthn();
    const options = await generateAuthenticationOptions({ rpID: rpId, userVerification: 'preferred' });
    req.session.passkeyChallenge = options.challenge;
    res.json(options);
  } catch (err) {
    logger.error({ err }, 'Passkey login options error');
    next(err);
  }
}

async function loginVerify(req, res, next) {
  try {
    const { verifyAuthenticationResponse } = await loadWebAuthn();
    const expectedChallenge = req.session.passkeyChallenge;
    if (!expectedChallenge) return res.status(400).json({ error: { message: 'No challenge found.' } });

    const passkey = await passkeyModel.findById(req.body.id);
    if (!passkey) return res.status(400).json({ error: { message: 'Passkey not found.' } });
    if (!passkey.email_verified) return res.status(403).json({ error: { message: 'Email not verified.' } });

    const verification = await verifyAuthenticationResponse({
      response: req.body,
      expectedChallenge,
      expectedOrigin: origin,
      expectedRPID: rpId,
      credential: {
        id: passkey.id,
        publicKey: passkey.public_key,
        counter: Number(passkey.counter),
        transports: passkey.transports || [],
      },
    });

    if (!verification.verified) return res.status(400).json({ error: { message: 'Authentication failed.' } });

    await passkeyModel.updateCounter(passkey.id, verification.authenticationInfo.newCounter);
    delete req.session.passkeyChallenge;

    req.session.regenerate(err => {
      if (err) return next(Object.assign(new Error('Login failed.'), { status: 500 }));
      req.session.userId = passkey.uid;
      req.session.user = { id: passkey.uid, username: passkey.username, email: passkey.email };
      req.session.save(saveErr => {
        if (saveErr) return next(Object.assign(new Error('Login failed.'), { status: 500 }));
        logger.info({ userId: passkey.uid }, 'User logged in via passkey');
        res.json({ data: { verified: true, user: req.session.user } });
      });
    });
  } catch (err) {
    logger.error({ err }, 'Passkey login verify error');
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const passkeys = await passkeyModel.findByUserId(req.session.userId);
    res.json({ data: passkeys });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const { passkeyId } = req.body;
    if (!passkeyId || typeof passkeyId !== 'string') {
      return res.status(400).json({ error: { message: 'Missing passkey ID.' } });
    }
    const deleted = await passkeyModel.remove(passkeyId, req.session.userId);
    if (!deleted) return res.status(404).json({ error: { message: 'Passkey not found.' } });
    logger.info({ userId: req.session.userId, passkeyId }, 'Passkey deleted');
    res.json({ data: { deleted: true } });
  } catch (err) {
    next(err);
  }
}

module.exports = { registerOptions, registerVerify, loginOptions, loginVerify, list, remove };
