// Whether this phone may look for people nearby. The phone's own prompt only ever appears from ask(), never by itself (ENC-037).
// Answers: 'ask' not asked yet, 'no' refused in the phone's settings, 'off' Bluetooth is off, 'none' this phone can't, 'on' ready.
self.Nearby = (() => {
  const app = () => self.Capacitor?.isNativePlatform?.() && self.Capacitor.nativePromise, call = async m => { try { return (await self.Capacitor.nativePromise('Nearby', m, {})).state || 'none'; } catch { return 'none'; } };
  let web = 'ask';   // in a browser there is no prompt to show, so asking simply works
  return { state: async () => app() ? call('state') : web, ask: async () => app() ? call('ask') : (web = 'on'), settings: () => { if (app()) call('settings'); }, where: () => self.Capacitor?.getPlatform?.() === 'android' ? 'Nearby devices' : 'Bluetooth' };
})();
