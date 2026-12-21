# Runs the Worker's fetch handler under plain node:http (serve.mjs) instead of the
# Cloudflare Workers runtime - for running the site without cf/wrangler or a
# Cloudflare account. See README "Run in Docker" for what this path can't do.
#
# Not used by `npm run deploy`, which still goes through `cf deploy`.
#
# The D1-backed palette gallery (/api/palettes, src/gallery.js) isn't available here:
# serve.mjs passes no D1 binding, so those routes answer 503 "not configured".
# Everything else (the front end in site/, /chains, the /beta tools, /api) is unaffected.
FROM node:26-alpine

WORKDIR /app

# No npm install: serve.mjs needs no packages (cf and wrangler are devDependencies it
# never touches). package.json still has to be here - its "type": "module" is what
# lets node load src/*.js as ES modules. .dockerignore keeps the context to these.
COPY --chown=node:node package.json serve.mjs ./
COPY --chown=node:node src ./src
COPY --chown=node:node site ./site

USER node

ENV SERVE_HOST=0.0.0.0
ENV PORT=8787
EXPOSE 8787

# node directly rather than `npm run serve`, so the stop signal reaches the server
# (serve.mjs exits on SIGTERM/SIGINT) instead of an npm -> sh -> node chain.
CMD ["node", "serve.mjs"]
