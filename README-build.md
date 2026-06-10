# Build Anchor program (GitHub Actions)

## How to get a build

1. Push your code to the `main` or `master` branch of **harisrobin/solana-dev-container**.
2. Open GitHub → your repo → **Actions**.
3. Click the latest **"Build Anchor Program"** run.
4. When it finishes (green), open the run and go to **Artifacts** at the bottom.
5. Download **program-and-idl** (zip). It contains:
   - `*.so` – program binary
   - `*.json` – IDL

## If the program is not at repo root

If your program (Cargo.toml + src/) lives in a subfolder, edit **build-anchor.yml** and set:

```yaml
working-directory: path/to/your/program
```

(e.g. `output/home/verdiii6464/projectS` if that folder is in the repo.)

## Manual run

You can also run the workflow by hand: Actions → Build Anchor Program → **Run workflow**.
