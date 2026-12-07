module.exports = {
  apps: [
    {
      name: 'meridian-crm',
      script: './node_modules/tsx/dist/cli.mjs',
      args: 'server.ts',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      windowsHide: true,
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
