// ===== Product options =====
// Copies each <select data-custom-field="N"> in a buy box to the Snipcart
// button's data-item-customN-value, so the choice made on the page is the one
// that lands in the cart. The options in the HTML and in the button's
// data-item-customN-options must match exactly.

(function () {
    'use strict';

    document.querySelectorAll('.buy-box').forEach(function (box) {
        var button = box.querySelector('.snipcart-add-item');
        if (!button) return;

        box.querySelectorAll('select[data-custom-field]').forEach(function (select) {
            function sync() {
                button.setAttribute('data-item-custom' + select.dataset.customField + '-value', select.value);
            }
            select.addEventListener('change', sync);
            sync();
        });
    });
})();
