// ===== Product image gallery + shop grid thumbnails =====
// Reads /products.json and swaps placeholder divs for real photos wherever
// they exist on disk. Any image that hasn't been added yet is left as the
// camera-icon placeholder — nothing looks broken either way.
//
// To add real photos: see README.md -> "Adding product photos". No changes
// to this file or to products.json are needed to drop a photo in.

(function () {
    'use strict';

    var PRODUCTS_JSON_PATH = '/products.json';
    var EXTENSION_FALLBACKS = ['jpg', 'jpeg', 'webp', 'png'];

    function withExtension(path, ext) {
        return path.replace(/\.[^./]+$/, '.' + ext);
    }

    function loadImage(src) {
        return new Promise(function (resolve) {
            var img = new Image();
            img.onload = function () { resolve(true); };
            img.onerror = function () { resolve(false); };
            img.src = src;
        });
    }

    // Tries the exact configured path first, then common extension swaps
    // (so dropping in a .webp where the JSON says .jpg just works).
    function resolveImage(path) {
        var match = path.match(/\.([^./]+)$/);
        var originalExt = match ? match[1].toLowerCase() : null;
        var candidates = [path];
        EXTENSION_FALLBACKS.forEach(function (ext) {
            if (ext !== originalExt) candidates.push(withExtension(path, ext));
        });

        return candidates.reduce(function (chain, candidate) {
            return chain.then(function (found) {
                if (found) return found;
                return loadImage(candidate).then(function (ok) { return ok ? candidate : null; });
            });
        }, Promise.resolve(null));
    }

    function altTextFor(productName, resolvedPath) {
        var file = resolvedPath.split('/').pop().replace(/\.[^./]+$/, '');
        if (file.toLowerCase() === 'main') return productName;
        return productName + ' — ' + file.replace(/-/g, ' ');
    }

    // ===== Shop grid + featured product thumbnails =====
    function hydrateGridThumbnails(products) {
        var wrappers = document.querySelectorAll('.product-image-wrapper[data-product-thumb]');

        wrappers.forEach(function (wrapper) {
            var slug = wrapper.getAttribute('data-product-thumb');
            var product = products[slug];
            var placeholderEl = wrapper.querySelector('.product-placeholder');
            var firstImage = product && product.images && product.images[0];
            if (!firstImage || !placeholderEl) return;

            var productName = (product && product.name) || slug;
            var isAboveTheFold = !!wrapper.closest('.shop-featured');

            resolveImage(firstImage).then(function (resolved) {
                if (!resolved) return;
                var img = document.createElement('img');
                img.src = resolved;
                img.alt = altTextFor(productName, resolved);
                img.className = 'product-image';
                if (!isAboveTheFold) img.loading = 'lazy';
                placeholderEl.replaceWith(img);
            });
        });
    }

    // ===== Product detail page gallery =====
    function hydrateProductGallery(products) {
        var galleries = document.querySelectorAll('.product-gallery[data-product-slug]');

        galleries.forEach(function (gallery) {
            var slug = gallery.getAttribute('data-product-slug');
            var productName = gallery.getAttribute('data-product-name') || slug;
            var product = products[slug];
            var images = (product && product.images) || [];
            var mainEl = gallery.querySelector('.gallery-main');
            var thumbsEl = gallery.querySelector('.gallery-thumbs');
            if (!mainEl) return;

            Promise.all(images.map(resolveImage)).then(function (resolved) {
                var available = resolved.filter(Boolean);

                if (available.length === 0) {
                    if (thumbsEl) thumbsEl.remove();
                    return; // leave the placeholder in place
                }

                function setMain(src) {
                    mainEl.innerHTML =
                        '<img src="' + src + '" alt="' + altTextFor(productName, src) + '" class="gallery-main-image">';
                }

                setMain(available[0]);

                if (available.length > 1 && thumbsEl) {
                    thumbsEl.innerHTML = available.map(function (src, i) {
                        return (
                            '<button type="button" class="gallery-thumb' + (i === 0 ? ' active' : '') + '" ' +
                            'data-src="' + src + '" aria-label="Show image ' + (i + 1) + ' of ' + available.length + '">' +
                            '<img src="' + src + '" alt="' + altTextFor(productName, src) + '" loading="lazy">' +
                            '</button>'
                        );
                    }).join('');

                    var thumbButtons = thumbsEl.querySelectorAll('.gallery-thumb');
                    thumbButtons.forEach(function (btn) {
                        btn.addEventListener('click', function () {
                            setMain(btn.getAttribute('data-src'));
                            thumbButtons.forEach(function (b) { b.classList.remove('active'); });
                            btn.classList.add('active');
                        });
                    });
                } else if (thumbsEl) {
                    thumbsEl.remove();
                }
            });
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        var hasGridThumbs = document.querySelector('.product-image-wrapper[data-product-thumb]');
        var hasGallery = document.querySelector('.product-gallery[data-product-slug]');
        if (!hasGridThumbs && !hasGallery) return;

        fetch(PRODUCTS_JSON_PATH)
            .then(function (res) { return res.json(); })
            .then(function (products) {
                if (hasGridThumbs) hydrateGridThumbnails(products);
                if (hasGallery) hydrateProductGallery(products);
            })
            .catch(function (err) {
                console.error('Behind the Curtain: failed to load products.json', err);
            });
    });
})();
