# Sample clothing pictures

These pictures are for the demo accounts in `database/seed.sql`
(`donny@example.com` and `sofia@example.com`, password `password123`),
so the closet and outfits look complete without uploading anything.
They're served at `http://localhost:3000/samples/<file name>`.

| File | Used for |
| --- | --- |
| `white-tee.png` | Donny's White t-shirt |
| `blue-jeans.png` | Donny's Blue jeans |
| `black-denim-jacket.png` | Donny's Black denim jacket |
| `white-sneakers.png` | Donny's White sneakers |
| `khaki-chinos.png` | Donny's Khaki chinos |
| `red-flannel.png` | Donny's Red flannel |
| `green-cap.png` | Donny's Green cap |
| `green-sundress.png` | Sofia's Green sundress |
| `brown-sandals.png` | Sofia's Brown sandals |

Pictures that real users upload through the website do NOT go here.
They go in `backend/uploads/`, which is never put on GitHub.

## Changing a picture

### Easiest: replace the file, keep the name

1. Take or find the new picture. Only use photos you're allowed to use:
   your own, or free-to-use ones from sites like Unsplash or Pexels.
2. Save it in this folder with **exactly the same name**, replacing the old one,
   e.g. a new `white-tee.png`.
3. Refresh the page in your browser. That's it: no database changes needed.

The name must match exactly, including `.png`. If your picture is a `.jpg`,
either convert it to PNG (on a Mac: open it in Preview → File → Export →
Format: PNG), or use the next way.

### Using a different file name (for example a .jpg)

1. Put the new file in this folder, e.g. `my-tee.jpg`.
2. Open `database/seed.sql` and change the matching line, e.g.
   `'/samples/white-tee.png'` → `'/samples/my-tee.jpg'`.
3. Reload the database (this resets everything to the sample data):

   ```
   mysql -h 127.0.0.1 -u root -p < database/schema.sql
   mysql -h 127.0.0.1 -u root -p < database/seed.sql
   ```

### Adding a new sample item

Add the picture here, then add a line to the matching
`INSERT INTO clothing_items` list in `database/seed.sql`, following the
same pattern, and reload the database as above.

### Just for a quick demo

Log in as a demo account, go to My Closet, click **Edit** on an item and
choose a new photo. This only changes it in your own database, and the
uploaded photo goes in `backend/uploads/`, not here.
