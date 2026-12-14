/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7e5eb42b'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "ce67e4e40a130bc6f17b6e5d87ec6317"
  }, {
    "url": "pwa-512x512.png",
    "revision": "23ff0953bfc225d0c3a39a140d921250"
  }, {
    "url": "pwa-192x192.png",
    "revision": "a185ebb970482e0fdfde2a5ca6b2605b"
  }, {
    "url": "index.html",
    "revision": "47a5fe9cc5f1bae7dcd1c15e2a2f549b"
  }, {
    "url": "icon.svg",
    "revision": "f7be00eff26ac7661829ca19029bc72e"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "90aa821a20ca4c38d40639268e3640bd"
  }, {
    "url": "fonts/Ubuntu-Regular.ttf",
    "revision": "bb3742cf8a16a467f9051e9e9c99ea00"
  }, {
    "url": "fonts/Ubuntu-Italic.ttf",
    "revision": "f8489c278d1746f8a57fd5d72c713e6e"
  }, {
    "url": "fonts/Ubuntu-Bold.ttf",
    "revision": "798b106b9e2db328131067a9187ae738"
  }, {
    "url": "fonts/Tinos-Regular.ttf",
    "revision": "cbe328c2a9f850aaf26de8ce0a62bab1"
  }, {
    "url": "fonts/Tinos-Italic.ttf",
    "revision": "27a0716b671f389290ab0195ca50ee36"
  }, {
    "url": "fonts/Tinos-BoldItalic.ttf",
    "revision": "c0e0cfb232644b93e6ea7a49677f1cd8"
  }, {
    "url": "fonts/Tinos-Bold.ttf",
    "revision": "087f797f869705e5cd3c890c156e815b"
  }, {
    "url": "fonts/Roboto-Regular.ttf",
    "revision": "dd44e0fc642bcee526f88d872435dcbb"
  }, {
    "url": "fonts/Roboto-Italic.ttf",
    "revision": "247c3a1015386e5add7e856584e8f06b"
  }, {
    "url": "fonts/Roboto-Bold.ttf",
    "revision": "3338a205f8d26019661a2656308f8b8f"
  }, {
    "url": "fonts/Poppins-Regular.ttf",
    "revision": "cd6b896a19b4babd1a2fa07498e9fc47"
  }, {
    "url": "fonts/Poppins-Italic.ttf",
    "revision": "07502c4fe46025097dd8b1e331182ee0"
  }, {
    "url": "fonts/Poppins-Bold.ttf",
    "revision": "124cd57d8f41f6db22a724f882dca3f4"
  }, {
    "url": "fonts/PlusJakartaSans-Regular.ttf",
    "revision": "ec6d5973505b96dc1b6065d1b0e56f4b"
  }, {
    "url": "fonts/PlusJakartaSans-Bold.ttf",
    "revision": "d19e33cac5f652d4ecbdf73b2c1885d6"
  }, {
    "url": "fonts/PTSans-Regular.ttf",
    "revision": "ec84922bc9137b9ff88a02b2b6137065"
  }, {
    "url": "fonts/PTSans-Italic.ttf",
    "revision": "20ad11e506f888098a23efd313feabe0"
  }, {
    "url": "fonts/PTSans-Bold.ttf",
    "revision": "7c7b7ca4398e42562fca32a3e7b83f17"
  }, {
    "url": "fonts/OpenSans-Regular.ttf",
    "revision": "bd422c3b13258ea45e5c311e0ebe9617"
  }, {
    "url": "fonts/OpenSans-Bold.ttf",
    "revision": "4d6cc5be18956d4e92272cb5b7efb0ef"
  }, {
    "url": "fonts/NotoSerif-Regular.ttf",
    "revision": "9a05e54d7afd067c0b940aa835666e2b"
  }, {
    "url": "fonts/NotoSerif-Italic.ttf",
    "revision": "32592725a57cc6e8c4cd2313d53a2cc4"
  }, {
    "url": "fonts/NotoSerif-Bold.ttf",
    "revision": "8a830234b8a0f947f2be8acab3ea4955"
  }, {
    "url": "fonts/NotoSansArabic-Regular.ttf",
    "revision": "3621f989c6af1564410f43568a752f10"
  }, {
    "url": "fonts/NotoSansArabic-Bold.ttf",
    "revision": "a9bbeefc82cedd91af2aedfd6ad4f38f"
  }, {
    "url": "fonts/NotoSans-Regular.ttf",
    "revision": "d36dcb78f876e306e0dd9e7b4c2f7628"
  }, {
    "url": "fonts/NotoSans-Italic.ttf",
    "revision": "32e7bf1f1aed5c0fad4f5690e8c41363"
  }, {
    "url": "fonts/NotoSans-Bold.ttf",
    "revision": "859f42498d3fcae33f5ae809c4f8c885"
  }, {
    "url": "fonts/Montserrat-Regular.ttf",
    "revision": "6133d7c8d5fdd8fe64037534b7bb99e0"
  }, {
    "url": "fonts/Montserrat-Bold.ttf",
    "revision": "cf3a2eaec658aed131fe6a8cc3cb19ca"
  }, {
    "url": "fonts/Merriweather-Regular.ttf",
    "revision": "09456aa2fd560c0b5ff73955961395b9"
  }, {
    "url": "fonts/Merriweather-Bold.ttf",
    "revision": "e792058e85328324c686ec989a48891b"
  }, {
    "url": "fonts/LiberationSans-Regular.ttf",
    "revision": "dceebf9db79d2acf4a12b8ef7c6fda3e"
  }, {
    "url": "fonts/LiberationSans-Italic.ttf",
    "revision": "d235bec3a6ae3a86fec2a79f2ab42c97"
  }, {
    "url": "fonts/LiberationSans-BoldItalic.ttf",
    "revision": "c190aa8a01fe181754e83d8fe9d6425d"
  }, {
    "url": "fonts/LiberationSans-Bold.ttf",
    "revision": "a720cdc76cacedfaaddc13de2bb7e6b5"
  }, {
    "url": "fonts/Lato-Regular.ttf",
    "revision": "c5c3b9b91ff2c85ab6dcf666f5d852b0"
  }, {
    "url": "fonts/Lato-Italic.ttf",
    "revision": "ef6c5ef3b6f15eb2b8fbb205d5f7492b"
  }, {
    "url": "fonts/Lato-Bold.ttf",
    "revision": "26af1ab89ca07c82f244395a9849e150"
  }, {
    "url": "fonts/Gelasio-Regular.ttf",
    "revision": "6a825be89c9e5f16e4242576b3821381"
  }, {
    "url": "fonts/EBGaramond-Regular.ttf",
    "revision": "38f10578fdda15fb0b2933026703c454"
  }, {
    "url": "fonts/CrimsonPro-Regular.ttf",
    "revision": "a8c3080beb14914067d5f8f30bc39556"
  }, {
    "url": "fonts/Cousine-Regular.ttf",
    "revision": "1c77ebb7b5ea7170983d7b112bef3f9d"
  }, {
    "url": "fonts/Cousine-Italic.ttf",
    "revision": "c332df49e021498d445546e1676eead1"
  }, {
    "url": "fonts/Cousine-Bold.ttf",
    "revision": "84a2dedaea530cee32141940e2bc27af"
  }, {
    "url": "fonts/Carlito-Regular.ttf",
    "revision": "891ae5d315c6346ba4a56bdd0ed06048"
  }, {
    "url": "fonts/Carlito-Italic.ttf",
    "revision": "d08e5e3c81be1e1511019d23bd633656"
  }, {
    "url": "fonts/Carlito-Bold.ttf",
    "revision": "b77e6c27eb45c412301d95a548aca5a2"
  }, {
    "url": "fonts/Caladea-Regular.ttf",
    "revision": "b9bb18f9eb8a451621ae59215a4970e9"
  }, {
    "url": "fonts/Caladea-Italic.ttf",
    "revision": "6d37793f433f8aed9724256780c56229"
  }, {
    "url": "fonts/Caladea-Bold.ttf",
    "revision": "3ff696eda196a4425571595c9b9a6f46"
  }, {
    "url": "fonts/Amiri-Regular.ttf",
    "revision": "8ea03f71824b9ba07346e4d58e230f1b"
  }, {
    "url": "fonts/Amiri-Bold.ttf",
    "revision": "532fb41f3f99ddec0ea531af3bf995a9"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/pdf.worker.min-CIqJB0yW.mjs",
    "revision": null
  }, {
    "url": "assets/index-u_TxbdHI.js",
    "revision": null
  }, {
    "url": "assets/index-BnLA3Wub.css",
    "revision": null
  }, {
    "url": "assets/aistudio/Gemini_Generated_Image_26m46o26m46o26m4_0bee538e.jpeg",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "90aa821a20ca4c38d40639268e3640bd"
  }, {
    "url": "pwa-192x192.png",
    "revision": "a185ebb970482e0fdfde2a5ca6b2605b"
  }, {
    "url": "pwa-512x512.png",
    "revision": "23ff0953bfc225d0c3a39a140d921250"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "ce67e4e40a130bc6f17b6e5d87ec6317"
  }, {
    "url": "assets/aistudio/Gemini_Generated_Image_26m46o26m46o26m4_0bee538e.jpeg",
    "revision": "256012ab734765442d5b352a0eaae7cf"
  }, {
    "url": "manifest.webmanifest",
    "revision": "1190483167c97bc51e9c26e84f2f1235"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("/index.html")));

}));
