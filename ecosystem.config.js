module.exports = {
  apps: [{
    name: "JS5_DBADMIN",
    script: "server.js",
    env: {
      NODE_ENV: "production",
      DB_HOST: "localhost",
      DB_USER: "demo_admin",
      DB_PASSWORD: "Demo@2026Secure!",
      DB_PORT: 3306,
      SESSION_SECRET: "JS5_DBADMIN_SECRET"
    }
  }]
};