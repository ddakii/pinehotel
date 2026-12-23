# Pine Hotel · Neon PostgreSQL

The local preview connects to Neon. Changes in the dashboard and reservations persist in the configured database. The original SQLite file is a historical backup only. Keep it, the .env file and any database credentials private.

## Local startup

1. Use Node.js 24 and run `npm ci` in the outputs directory on a fresh computer.
2. Keep the existing .env on this computer. For a fresh installation, copy .env.example to .env, set DATABASE_URL to the pooled Neon URL and set a unique ADMIN_PASSWORD of at least 12 characters. Keep credentials out of source control.
3. Run `npm run db:check` for an existing database. Use `npm start` or Preview.cmd when the server is stopped. Open http://127.0.0.1:43785/ or http://127.0.0.1:43785/admin. The local preview password exception is restricted to loopback and disabled on Vercel. Use separate credentials and databases for production and previews.
4. To rotate a database password, change it in Neon, replace DATABASE_URL wherever configured and restart or redeploy the app. Avoid exposing credentials in screenshots, logs or messages.

## Creating a fresh database

This project has already been imported. No further import is required. For a different empty Neon branch, choose one of the following commands. Run locally with the target DATABASE_URL set. Migration commands use the direct Neon endpoint for schema work.

- `npm run db:init` creates the pine schema and sample rooms on an empty database.
- `npm run db:import` reads SQLITE_SOURCE (default pine.sqlite) and existing uploaded JPEGs under public. Stop writes to the old app first. The import runs in a transaction, checks source data against the result and refuses to overwrite an occupied destination. It leaves SQLite intact.
- `npm run db:check` reports counts without guest details.

## Using the dashboard

- **Overview** shows inventory in use, arrivals and departures for today. Booking value includes every active stay arriving this month. Click a metric to see its reservations. Refresh to fetch new guest bookings.
- **Rooms** lets you add a category, change quantities, set capacity, enter localized amenities and descriptions, and reorder photos. Archive categories to hide them while preserving their history. Move active stays first.
- **Rates** sets the nightly base rate and a supplement for Friday and Saturday. A seasonal rate replaces the usual base for the selected nights. Tax is added at checkout. Existing booking totals stay unchanged.
- **Availability** shows seven days at a time. Click a day to see bookings or block rooms for maintenance. The end date is the first open day. Edit or remove closures in the list below. The system checks existing bookings before accepting a reduction in inventory.
- **Photos** lets you choose a position or reorder a gallery. Upload JPEG, PNG or WebP files up to 15 MB each. Uploads are resized and saved immediately as public JPEGs. Save changes to apply them to the page. Removing photos from a gallery keeps them available for reuse and version recovery. Only upload approved public images.
- **Website** lets you select English, Albanian or German. Edit each language separately. Save and refresh the guest website to verify your changes. Use a line break in the hero heading to start an italic second line.
- **Settings** controls tax, demo labels, email, phone, social links and the map address. Enter WhatsApp as international digits and Instagram as a username. Leave unknown values empty. The map address is sent to Google Maps when embedded. Version history restores all hotel settings together, including rates and closures. It keeps reservations intact.
- **Reservations** filters by guest, reference, date or status. Open Manage to change a stay or process a request. Use Recalculate total when you want current rates to replace the agreed total. Export CSV downloads the filtered list. Keep exports private.

## Vercel setup

Use outputs as the Vercel project root in the current repository. Use Node.js 24, the Other framework preset, no build command and the public output directory. The API entry point is api/pine.js. vercel.json provides URL rewrites. No writable filesystem is required. Original media is served statically. Uploaded JPEGs are stored in PostgreSQL, up to 3 MB after client-side conversion.

Set DATABASE_URL, ADMIN_PASSWORD and ORIGIN in Vercel. Use a pooled Neon URL, a unique strong password and the full HTTPS site origin without a trailing slash. Leave LOCAL_PREVIEW unset. Keep preview deployments separate from real bookings. Do not commit .env, SQLite backups or the work directory. Configure RESEND_KEY and FROM for optional emails, then set the hotel email in Settings. Guest management links are private. Test login, availability, uploads and email delivery after deployment. The Vercel deployment itself has not been tested.

## Before taking real bookings

Verify room data, taxes, photos, cancellation and privacy terms, translations, email delivery and media rights. Dates use UTC. Set up database backups and recovery tests. Review administrator access, data retention, rate limiting and deployment security. Payment is at the hotel. No online payment gateway or channel manager is configured.
