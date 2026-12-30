# BurstSort

**[Open the interactive demo ↗](https://groot736.github.io/groot736/burstsort/)**

Run the full browser review tool with generated examples or your own photos.

A browser-based contact sheet for photographers. Drop in similar frames, compare suggested picks and export a shortlist. An optional Python utility copies the chosen originals into a new folder.

![Two groups of sample landscapes with different focus scores and one pick per group](preview.jpg)

## Try it in a minute

Use Python 3.10+ and a current browser with Web Workers, OffscreenCanvas and ImageBitmap. No package install, API key or account is required.

```sh
git clone https://github.com/groot736/BurstSort.git
cd BurstSort
python3 -m http.server 8091 --bind 127.0.0.1
```

Open [127.0.0.1:8091](http://127.0.0.1:8091) and choose **Try sample set**. Nine generated JPEGs go through the same analysis pipeline as an import. Pick a different frame, export the JSON and lower the distance slider to see groups split. Changing distance resets manual picks.

## From a shoot to a shortlist

Import up to 300 JPEG, PNG or WebP files from one directory, at most 32 MiB each. For RAW shoots, use JPEG previews. Large decoded images can still exceed available memory. A new import replaces the current set.

1. Adjust **Match distance** to control grouping. Zero matches identical signatures, which can still represent different images.
2. Select one frame per group. **Use focus scores** restores all automatic suggestions.
3. Choose **Save review** to download a manifest with filenames, IDs, dimensions, sizes, scores and selections. Images stay in the browser. Reloading clears the session.

Choose **Compare** to inspect original files side by side. Use the arrow keys to browse, switch between fit and 100%, then pick the better frame. **Download picks** saves an uncompressed ZIP with numbered originals, including their original metadata. The ZIP limit is 512 MiB. No server receives the photos.

To resume, reimport the same photos, set the original match distance and choose **Restore review** with the saved JSON. Matching uses file name, size and SHA-256. Review order may change. Use HTTPS or localhost for Web Crypto.

For larger sets or command-line copying, open another terminal in the same project folder. Substitute your own paths below. The first command only lists files.

```sh
python3 collect_picks.py ~/Downloads/burstsort-picks.json ~/Pictures/shoot
python3 collect_picks.py ~/Downloads/burstsort-picks.json ~/Pictures/shoot --copy-to ~/Pictures/keepers
```

[The helper](collect_picks.py) checks filenames and byte counts before copying. It rejects links, duplicate picks by name and existing destination folders. Keep the source folder unchanged during review. New reviews include SHA-256 fingerprints so even same-size replacements are detected. Older reviews support filename and size checks only. An interrupted copy can leave partial output. Originals are never moved or deleted.

## How it works

| Stage | Implementation |
| --- | --- |
| Decode | A [Web Worker](worker.mjs) processes one image at a time, produces a thumbnail and releases the bitmap. |
| Compare | The [analysis module](analysis.mjs) compares horizontal and vertical neighbors on a 9 × 9 grayscale grid to produce a 128-bit perceptual signature. |
| Group | A BK-tree finds nearby signatures by Hamming distance. Union–find merges connected frames. A bridge can join two images that are farther apart than the slider value. |
| Rank | Variance of the Laplacian on a 128 × 128 sample estimates sharpness. The first image wins ties. Noise and textured backgrounds can outscore the intended subject. |
| Export | The selected ID and original suggestion are stored separately. IDs distinguish files with identical names in the browser. |

The tree can prune unrelated subtrees for tight thresholds. Worst-case grouping still takes quadratic time. The signatures are sensitive to rotation and cropping and largely ignore color. Review suggestions before copying.

## Tests

```sh
node --test analysis.test.mjs
python3 -m unittest -v
```

Use Node.js 20+ for the JavaScript tests. [Index tests](analysis.test.mjs) compare 120 queries against exhaustive search, then check transitive groups, ties and export overrides. [Copy tests](test_collect.py) cover source preservation, invalid paths, duplicate names and changed sizes.
