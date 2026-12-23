# RenTata — rental directory prototype

A housing and room listing website that helps people
discover available rental properties.

## Admin functions
The Admin page now supports:
- Add a new listing/place.
- Edit an existing listing.
- Delete a listing.
- Reset to the original demo listings.
- Browser persistence through `localStorage`.

The add/edit form follows the uploaded Boarding House / Apartment Listing Sheet, including property/owner, address/landmark, barangay, GPS pin, room type, price, deposit/advance, amenities, occupancy rules, curfew, contact details, photos, vacancy status, and last-confirmed date.

Website-only management fields were also retained: building type, listing tier, status, and Creator's Choice endorsement.

## Important
This is still a front-end prototype. Data is saved only in the current browser. It is not yet a secure multi-user admin system.

For the real deployment, connect the listing data to Supabase, add Supabase Auth/RLS for admin access, and use Supabase Storage for uploaded photos.

## Technologies
- HTML
- CSS
- JavaScript
- Supabase Authentication
- Supabase Database
- Supabase Storage
- Leaflet and OpenStreetMap

## Features
- Search, filter, and sort rental listings
- Listing details and photo gallery
- Owner dashboard
- Admin dashboard
- Supabase authentication and role-based access
- Listing analytics
- Property map and directions

## Run locally
1. Open this project folder in VS Code.
2. Run the website using a local development server.
3. Configure the Supabase frontend credentials.
4. Open index.html through the local server.

## Security
Never commit service-role keys, database passwords,
or other secret credentials.
