'use strict';

var http = require('http');
var https = require('https');

function callOpenAi(baseUrl, model, systemText, userText, maxTokens, options) {
  options = options || {};
  var timeoutMs = options.timeoutMs != null ? options.timeoutMs : 30000;
  var retryMs = options.retryMs != null ? options.retryMs : 250;
  var maxRetries = options.maxRetries != null ? options.maxRetries : 1;

  if (!baseUrl || typeof baseUrl !== 'string') throw new Error('baseUrl is required');
  var url = new URL(baseUrl);
  var transport = url.protocol === 'https:' ? https : http;
  var path = url.pathname ? url.pathname.replace(/\/+$/, '') + '/chat/completions' : '/chat/completions';

  var body = JSON.stringify({
    model: model,
    messages: [
      (systemText ? [{ role: 'system', content: systemText }] : []),
      { role: 'user', content: userText },
    ],
    max_tokens: maxTokens,
  });

  var attempt = function () {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error('timed out')); }, timeoutMs);

      var headers = {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      };
      if (options && options.headers) {
        var keys = Object.keys(options.headers);
        for (var i = 0; i < keys.length; i++) {
          headers[keys[i]] = options.headers[keys[i]];
        }
      }

      var req = transport.request({
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: path,
        method: 'POST',
        headers: headers,
      }, function (res) {
        clearTimeout(timer);
        var data = '';
        res.on('data', function (c) { data += c; });
        res.on('end', function () {
          var parsed = null;
          try { parsed = JSON.parse(data); } catch (e) {}
          if (parsed && parsed.error && parsed.error.message) {
            reject(new Error(parsed.error.message));
            return;
          }
          if (parsed && parsed.choices && parsed.choices[0] && parsed.choices[0].message && parsed.choices[0].message.content) {
            var text = String(parsed.choices[0].message.content).trim();
            resolve(text);
            return;
          }
          reject(new Error('Empty response from provider'));
        });
      });

      req.on('error', function (e) {
        clearTimeout(timer);
        var message = e.message;
        if (/ECONNREFUSED|ECONNRESET|ENOTFOUND|ETIMEDOUT|timed? out/i.test(message)) {
          reject(new Error('Provider is not running or refused the connection'));
          return;
        }
        reject(new Error(message));
      });

      req.write(body);
      req.end();
    });
  };

  var retries = 0;
  return new Promise(function (outerResolve, outerReject) {
    function next() {
      attempt().then(function (text) {
        outerResolve(text);
      }).catch(function (e) {
        if (retries < maxRetries && /timed out|timeout/i.test(e.message)) {
          retries++;
          setTimeout(function () { next(); }, retryMs);
          return;
        }
        outerReject(e);
      });
    }
    next();
  });
}

module.exports = { callOpenAi: callOpenAi };
