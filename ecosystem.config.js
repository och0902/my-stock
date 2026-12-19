module.exports = {
  apps: [
    {
      name: 'my-stock-backend',
      cwd: './backend',
      script: 'server.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 5341,
      },
    },
    {
      name: 'my-stock-frontend',
      cwd: './frontend',
      script: 'serve',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      env: {
        PM2_SERVE_PATH: './dist',
        PM2_SERVE_PORT: 5340,
        PM2_SERVE_SPA: 'true',
        PM2_SERVE_HOMEPAGE: '/index.html',
      },
    },
  ],
};
