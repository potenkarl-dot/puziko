// Compatibility for older installations that still hold /puziko/sw.js.
// app.js only registers /puziko/OneSignalSDKWorker.js, with the same scope.
// This file has no separate caching or push implementation.
importScripts('/puziko/OneSignalSDKWorker.js');
