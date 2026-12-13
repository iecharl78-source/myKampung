// Penomboran halaman ringkas untuk senarai panjang: potong baris mengikut halaman dan papar kawalan Sebelum/Seterusnya.
export function createPager(onChange,size=10){
 const state={page:1,size};
 return {
  reset(){state.page=1;},
  slice(rows){const pages=Math.max(1,Math.ceil(rows.length/state.size));if(state.page>pages)state.page=pages;const start=(state.page-1)*state.size;return rows.slice(start,start+state.size);},
  // label: contoh 'jenis bantuan'; extra: teks tambahan selepas kiraan.
  footer(total,label,extra=''){
   const pages=Math.max(1,Math.ceil(total/state.size)),start=total?(state.page-1)*state.size+1:0,end=Math.min(total,state.page*state.size);
   const sizes=[10,25,50,100].map(n=>`<option value="${n}" ${n===state.size?'selected':''}>${n}</option>`).join('');
   return `<div class="table-pager"><span>Memaparkan ${start}–${end} daripada ${total} ${label}${extra}</span><span class="table-pager-nav"><label>Baris<select class="pager-size" aria-label="Bilangan baris setiap halaman">${sizes}</select></label>${pages>1?`<button type="button" class="secondary" data-pager-page="${state.page-1}" ${state.page<=1?'disabled':''}>‹ Sebelum</button><span>Halaman ${state.page} / ${pages}</span><button type="button" class="secondary" data-pager-page="${state.page+1}" ${state.page>=pages?'disabled':''}>Seterusnya ›</button>`:''}</span></div>`;
  },
  bind(container){
   container.querySelectorAll('[data-pager-page]').forEach(b=>b.onclick=()=>{state.page=Number(b.dataset.pagerPage);onChange();});
   const select=container.querySelector('.pager-size');if(select)select.onchange=()=>{state.size=Number(select.value);state.page=1;onChange();};
  }
 };
}
