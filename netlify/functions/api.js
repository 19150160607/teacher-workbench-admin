const serverless = require('serverless-http');
const app = require('../../server');

const FUNCTION_PREFIX = '/.netlify/functions/api';

exports.handler = serverless(app, {
  basePath: '/.netlify/functions',
  request(request) {
    let url = request.url || '/';
    if (url.startsWith(FUNCTION_PREFIX)) {
      url = '/api' + url.slice(FUNCTION_PREFIX.length);
      request.url = url;
    }
  }
});
