module.exports = {
  apps: [
    {
      name: "coderank.butterstudio.in:4000",
      script: "npm",
      args: "start",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: 4000,
      },
      error_file: "./logs/frontend-error.log",
      out_file: "./logs/frontend-out.log",
      log_file: "./logs/frontend-combined.log",
      time: true,
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_memory_restart: "300M",
      ignore_watch: ["node_modules", "logs", ".git"],
    },
  ],
};
