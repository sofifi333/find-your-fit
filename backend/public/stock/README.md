# Stock photos for color theory

Images in this folder are served at `/stock/<file name>`.

The color theory suggestions in `database/seed.sql` (table `color_suggestions`)
each have an optional `image_url`. To show a stock photo for a suggestion:

1. Add the image here, for example `burgundy-sweater.jpg`.
   Only use photos you have the rights to (your own, or free-license sites
   like Unsplash or Pexels).
2. Point the suggestion at it:

```sql
UPDATE color_suggestions
SET image_url = '/stock/burgundy-sweater.jpg'
WHERE color_name = 'Burgundy' AND kind = 'clothing';
```

To make the change permanent, add the same `image_url` values to `seed.sql`.
Until a suggestion has an image, the frontend can show a color swatch using its `hex` value.
