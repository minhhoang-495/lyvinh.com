/* Menu các dòng khăn dưới chữ "Sản phẩm" (kiểu dáng ở css/chung.css).
   Việc mở ra đã do CSS lo; ở đây chỉ thêm: phím Esc để đóng, và đóng lại sau khi bấm chọn. */
(function(){
  var o = document.querySelector('.co-td');
  if (!o) return;
  function dong(){ o.classList.add('an'); }
  function mo(){ o.classList.remove('an'); }
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Escape' || !(o.matches(':hover') || o.contains(document.activeElement))) return;
    dong();
    if (o.querySelector('.thuc-don').contains(document.activeElement)) o.querySelector('a').focus();
  });
  o.querySelector('.thuc-don').addEventListener('click', function(e){ if (e.target.closest('a')) dong(); });
  o.addEventListener('mouseenter', mo);
  o.addEventListener('mouseleave', mo);
  o.addEventListener('focusout', function(e){ if (!o.contains(e.relatedTarget)) mo(); });
})();
