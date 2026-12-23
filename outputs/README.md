# Pine Hotel · local demonstration

Requires Node.js 24 with built-in SQLite. No npm packages or build step are required. Run from the folder containing server.mjs. This local preview already has an administrator password. Keep the existing .env private.

## Start or enable staff access

1. Only on a fresh installation, copy .env.example to .env and set ADMIN_PASSWORD to a unique random password of at least 12 characters. Keep the file and database private. Never serve this directory as a static website.
2. Run `node --env-file=.env server.mjs`. If the preview is running, use another PORT and matching ORIGIN, or stop the preview first. To use an independent database, change DB. The default database is created on first use and survives restarts. Use a new DB filename to reset the demo.
3. Visit http://127.0.0.1:43785/ and /admin on the selected port. Use only fictional guest information. Sessions last eight hours or until restart.
## Using the dashboard

- **Overview** shows inventory in use, arrivals and departures for today. Booking value includes every active stay arriving this month. Click a metric to see its reservations. Refresh to fetch new guest bookings.
- **Rooms** lets you add a category, change quantities, set capacity, enter localized amenities and descriptions, and reorder photos. Archive categories to hide them while preserving their history. Move active stays first.
- **Rates** sets the nightly base rate and a supplement for Friday and Saturday. A seasonal rate replaces the usual base for the selected nights. Tax is added at checkout. Existing booking totals stay unchanged.
- **Availability** shows seven days at a time. Click a day to see bookings or block rooms for maintenance. The end date is the first open day. Edit or remove closures in the list below. The system checks existing bookings before accepting a reduction in inventory.
- **Photos** lets you choose a position or reorder a gallery. Upload JPEG, PNG or WebP files up to 15 MB each. Uploads are resized and saved immediately as public JPEGs. Save changes to apply them to the page. Removing photos from a gallery keeps them available for reuse and version recovery. Only upload approved public images.
- **Website** lets you select English, Albanian or German. Edit each language separately. Save and refresh the guest website to verify your changes. Use a line break in the hero heading to start an italic second line.
- **Settings** controls tax, demo labels, email, phone, social links and the map address. Enter WhatsApp as international digits and Instagram as a username. Leave unknown values empty. The map address is sent to Google Maps when embedded. Version history restores all hotel settings together, including rates and closures. It keeps reservations intact.
- **Reservations** filters by guest, reference, date or status. Open Manage to change a stay or process a request. Use Recalculate total when you want current rates to replace the agreed total. Export CSV downloads the filtered list. Keep exports private.

## Deployment for evaluation

Use one persistent Node process on a private host, not ephemeral serverless storage. Copy public, validate.mjs and server.mjs, mount persistent writable storage for DB and uploads, set ORIGIN to the HTTPS origin without a trailing slash, and proxy to the configured port preserving Host. Restrict access to testers. Back up the SQLite database and media. Dates use UTC. Set RESEND_KEY and FROM for a verified sender and set the hotel's email in the dashboard. With those values, reservations and updates trigger best-effort emails to management and guest. The private link grants access to the booking. Keep it confidential. Without credentials, copy the link from the confirmation screen. No card data is collected.

## Before public launch

Replace demo details, rates, photos, taxes, contact information and sample policy copy with approved material. Confirm media and soundtrack usage rights. Review translations, email templates and legal requirements. Confirm location, ski facilities and travel guidance. Test mail delivery and implement retries. Harden and audit authentication, request validation, media uploads, proxy rate limits, data retention and backup recovery. No payment gateway, live weather, cloud storage, channel manager, PostgreSQL migrations or Vercel setup is included. This project uses plain browser JavaScript and Node SQLite instead of Next.js and Prisma.
