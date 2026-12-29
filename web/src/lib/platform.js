const ua = navigator.userAgent
export const isIOS = /iphone|ipad|ipod/i.test(ua) || (/mac/i.test(ua) && navigator.maxTouchPoints > 1)
export const system = isIOS ? 'iphone' : /android/i.test(ua) ? 'android' : /mac/i.test(ua) ? 'mac' : /linux|cros/i.test(ua) ? 'linux' : 'windows'
