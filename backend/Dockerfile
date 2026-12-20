FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production
# The sign-in page only offers demo role buttons, so the image enables them. Set DEMO_LOGIN=false at runtime to switch off.
ENV DEMO_LOGIN=true

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

# Create uploads directory
RUN mkdir -p uploads && chown -R node:node uploads

USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=7s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Seed is idempotent; ";" keeps the server starting when ADMIN_* is unset. DEMO_LOGIN adds sample data to an empty database.
CMD ["sh", "-c", "node src/seed.js $([ \"$DEMO_LOGIN\" = true ] && echo --demo); exec node src/server.js"]
