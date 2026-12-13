import { spawn } from 'node:child_process';
const child = spawn(process.execPath, ['node_modules/expo/bin/cli', 'export', '--platform', 'web', '--output-dir', '.smoke-dist'], {
 stdio: 'inherit',
 env: { ...process.env, EXPO_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:8765', EXPO_PUBLIC_SUPABASE_ANON_KEY: 'local-smoke-public-key' },
});
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
