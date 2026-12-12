import { submitIndexNowBatch } from '../src/utils/indexNow';

async function main() {
  const args = process.argv.slice(2).filter((arg) => arg.startsWith('https://'));
  const result = await submitIndexNowBatch(args.length > 0 ? args : undefined);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
