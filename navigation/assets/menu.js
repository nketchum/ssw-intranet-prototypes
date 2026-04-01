document.querySelectorAll('.menu-trigger').forEach(function (trigger) {
  trigger.addEventListener('click', function () {
    var item = trigger.closest('.menu-item');
    var isOpen = item.classList.contains('open');

    document.querySelectorAll('.menu-item.open').forEach(function (openItem) {
      openItem.classList.remove('open');
    });

    if (!isOpen) {
      item.classList.add('open');
    }
  });
});
