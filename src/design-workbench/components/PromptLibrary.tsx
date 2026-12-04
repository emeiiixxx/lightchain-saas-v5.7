import { Divider } from '../../components/ui';
import { PromptSaveReferencesField } from '../../components/PromptSaveReferencesField';
import { promptReferenceSaveError } from '../../prompt-reference-save';
import { copyPromptToClipboard } from '../../prompt-clipboard';
// Adapted from the v5.3 PromptTools component; v5.4 adds optional prompt covers.
import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Button, Icon, IconButton } from './ui';
import { useLocale } from '../LocaleContext';
import type { Notify } from '../notification';
import { PromptCoverField } from './PromptCoverField';
import { PromptDetailCover } from '../../components/PromptDetailCover';
import { PromptReplaceNotice } from '../../components/PromptReplaceNotice';
import { PromptReferenceImages } from '../../components/PromptReferenceImages';
import { PromptLibraryNavigation } from '../../components/PromptLibraryNavigation';
import { PromptCardMenu } from '../../components/PromptCardMenu';
import { applyPromptBatch } from '../../prompt-storage';
import { PromptBatchRow, PromptBatchFooter } from '../../components/PromptLibraryBatch';
import { usePromptBatch } from '../../usePromptBatch';
import './prompt-library.css';
import '../../components/prompt-save-popover.css';
import { Icon as SharedIcon } from '../../components/ui';
import type { PromptSaveOptions, PromptStoreResult } from '../../prompt-storage';
import { promptCopyName } from '../../prompt-library-copy';
import type { LibraryImage } from '../asset-library';
import type { PromptEntry, PromptReferenceImage } from '../../prompt-types';
import { getPromptCategories } from '../../prompt-categories';
import type { useSavedPrompts } from '../useSavedPrompts';
import { usePromptCategoryResolver } from '../../useSavedPrompts';
import { PromptCategoryBadge, PromptCategoryField } from '../../components/PromptCategories';
export type { PromptEntry } from '../../prompt-types';
type Entry = PromptEntry;
type PromptCategoryActions = Pick<ReturnType<typeof useSavedPrompts>, 'customCategories' | 'categoryIdentities' | 'createCategory' | 'manageCategories'>;
export function SavePrompt({anchor,phase,entries,uploads,onUpload,onNotify,onClose,onSave,customCategories,categoryIdentities,createCategory,referenceCount}:{referenceCount:number;anchor:HTMLElement;phase:'enter'|'exit';entries:Entry[];uploads:LibraryImage[];onUpload:(image:LibraryImage)=>void;onNotify:Notify;onClose:()=>void;onSave:(name:string,category:string,coverUrl?:string,options?:PromptSaveOptions,includeReferences?:boolean)=>Promise<PromptStoreResult>}&PromptCategoryActions){
 const { t, locale } = useLocale();
 const ref=useRef<HTMLDivElement>(null);const nameInput=useRef<HTMLInputElement>(null);const [name,setName]=useState('');const [category,setCategory]=useState('all');const [coverUrl,setCoverUrl]=useState<string>();
 const [addingCategory,setAddingCategory]=useState(false);
 const [includeReferences,setIncludeReferences]=useState(false);
 useEffect(()=>{if(phase==='enter')setIncludeReferences(false);},[anchor,phase]);
 const resolveCategory=usePromptCategoryResolver(categoryIdentities);
 const fieldCategoryOptions=getPromptCategories(entries,{category},customCategories);
 const normalizedCategory=resolveCategory(category);
 const selectedCategory=fieldCategoryOptions.includes(normalizedCategory)?normalizedCategory:'all';
 useEffect(()=>{if(category!==selectedCategory)setCategory(selectedCategory);},[category,selectedCategory]);
 const saving=useRef(false);const [busy,setBusy]=useState(false);const [coverBusy,setCoverBusy]=useState(false);const coverReading=useRef(false);const pickerActive=useRef(false),confirmationActive=useRef(false);
 const save=async()=>{
   if(addingCategory||saving.current||coverReading.current||pickerActive.current||confirmationActive.current||!name.trim())return;
   saving.current=true;
   try{
     setBusy(true);
     await onSave(name.trim(),selectedCategory,coverUrl,{locale},referenceCount>0&&includeReferences);
   }catch{onNotify(promptReferenceSaveError(locale),'error');}finally{saving.current=false;setBusy(false);}
 };
 useLayoutEffect(()=>{const el=ref.current!;el.showPopover();let frame=0;const place=()=>{const r=anchor.getBoundingClientRect();el.style.left=`${Math.max(8,Math.min(r.left,innerWidth-el.offsetWidth-8))}px`;el.style.top=`${Math.max(8,r.top-el.offsetHeight-8>=8?r.top-el.offsetHeight-8:Math.min(r.bottom+8,innerHeight-el.offsetHeight-8))}px`;frame=requestAnimationFrame(place);};place();el.querySelector('input')?.focus({preventScroll:true});return()=>cancelAnimationFrame(frame);},[anchor]);
 useEffect(()=>{const outside=(e:PointerEvent)=>{if(!saving.current&&!coverReading.current&&!pickerActive.current&&!confirmationActive.current&&e.target instanceof Node&&!ref.current?.contains(e.target)&&!anchor.contains(e.target))onClose();};document.addEventListener('pointerdown',outside,true);return()=>document.removeEventListener('pointerdown',outside,true);},[anchor,onClose]);
 return <div ref={ref} popover="manual" data-overlay data-select-popup role="dialog" aria-label={t('保存提示词')} aria-busy={busy||coverBusy} className="prompt-save-popover prompt-save-popover--designed" data-node-id="515:43930" data-phase={phase} inert={phase==='exit'} onKeyDown={e=>{if(pickerActive.current||confirmationActive.current)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!saving.current&&!coverReading.current){onClose();anchor.focus({preventScroll:true});}}if(e.key==='Enter'&&e.target===nameInput.current&&!e.nativeEvent.isComposing){e.preventDefault();void save();}}}>
 <header><h3>{t('保存提示词')}</h3><Button className="prompt-save-close lc-button--icon" aria-label={t('关闭')} disabled={busy} onClick={onClose}><SharedIcon name="promptSaveClose" size={16}/></Button></header>
 <div className="prompt-save-body">
 <label className="prompt-save-title-field"><span className="prompt-save-label">{t('提示词标题')} <em className="prompt-required">*</em></span><div className="prompt-name-input"><input ref={nameInput} aria-label={t('提示词名称')} placeholder={t('请输入名称')} value={name} maxLength={50} required disabled={busy} onChange={e=>setName(e.target.value)}/><span>{name.length}/50</span></div></label>
 <PromptCategoryField onAddingChange={setAddingCategory} size="s" addIcon="promptSaveAdd" onConfirmationActiveChange={active=>{confirmationActive.current=active;}} categories={fieldCategoryOptions} value={selectedCategory} locale={locale} onChange={setCategory} disabled={busy||coverBusy} onCreateCategory={name=>createCategory(name,locale)}/>
 <PromptSaveReferencesField locale={locale} referenceCount={referenceCount} value={includeReferences} disabled={busy||coverBusy} onChange={setIncludeReferences}/>
 <Divider/>
 <PromptCoverField compact disabled={busy} value={coverUrl} uploads={uploads} onUpload={onUpload} onChange={setCoverUrl} onBusy={value=>{coverReading.current=value;setCoverBusy(value);}} onPickerActiveChange={active=>{pickerActive.current=active;}} onNotify={onNotify}/>
 </div>
 <footer><Button variant="secondary" disabled={busy} onClick={onClose}>{t('取消')}</Button><Button variant="primary" disabled={addingCategory||busy||coverBusy||!name.trim()} onClick={()=>void save()}>{t('保存')}</Button></footer></div>;
}
function useModal(ref:RefObject<HTMLDialogElement|null>){useEffect(()=>{const old=document.activeElement as HTMLElement|null;const el=ref.current!;el.showModal();return()=>{el.close();if(old?.isConnected)old.focus({preventScroll:true});};},[]);}
export function PromptLibrary({phase,entries,uploads,onUpload,onStore,onNotify:notify,onClose,onApply,customCategories,categoryIdentities,createCategory,manageCategories}:{phase:'enter'|'exit';entries:Entry[];uploads:LibraryImage[];onUpload:(image:LibraryImage)=>void;onStore:(e:Entry[],baseline?:Entry[],options?:PromptSaveOptions)=>Promise<PromptStoreResult>;onNotify:Notify;onClose:()=>void;onApply?:(content:string,mode:'replace'|'append',referenceImages?:PromptReferenceImage[])=>void}&PromptCategoryActions){
 const { t, locale } = useLocale();const ref=useRef<HTMLDialogElement>(null);useModal(ref);const [selected,setSelected]=useState(entries[0]?.id??'');const [query,setQuery]=useState('');const [draft,setDraft]=useState<Entry|null>(null);
 const draftOriginal=useRef<Entry|null>(null);
 const [category,setCategory]=useState('all');
 const [addingCategory,setAddingCategory]=useState(false);
 const resolveCategory=usePromptCategoryResolver(categoryIdentities);
 const categoryOptions=getPromptCategories(entries,draft,customCategories);
 const fieldCategoryOptions=getPromptCategories(entries,draft,customCategories);
 const normalizedDraftCategory=resolveCategory(draft?.category);
 const draftCategory=fieldCategoryOptions.includes(normalizedDraftCategory)?normalizedDraftCategory:'all';
 useLayoutEffect(()=>{
   // Category management commits independently; deleted categories must not be
   // restored by saving an older prompt edit or by later recreating the name.
   const baseline=draftOriginal.current;
   if(baseline){const category=resolveCategory(baseline.category);if(baseline.category!==category)draftOriginal.current={...baseline,category};}
   setDraft(previous=>previous&&previous.category!==draftCategory?{...previous,category:draftCategory}:previous);
 },[draft?.category,draftCategory,customCategories]);
 const activeCategory=resolveCategory(category);
 useEffect(()=>{if(category!==activeCategory)setCategory(activeCategory);},[category,activeCategory]);
 const listId=useId();
 const draftMaxLength=Math.max(2000,entries.find(entry=>entry.id===draft?.id)?.content.length??0);
 const [menu,setMenu]=useState<{entry:Entry;anchor:HTMLElement}|null>(null);
 const [coverBusy,setCoverBusy]=useState(false);
 const [referenceBusy,setReferenceBusy]=useState(false);
 const [saving,setSaving]=useState(false);
 const savingRef=useRef(false);
 const startSaving=()=>{savingRef.current=true;setSaving(true);setMenu(null);};
 const finishSaving=()=>{savingRef.current=false;setSaving(false);};
 const previousSelection=useRef(selected);
 useEffect(()=>{if(!selected&&entries.length&&!draft)setSelected(entries[0].id);},[selected,entries,draft]);
 const isNew=!!draft&&!entries.some(e=>e.id===draft.id);
 const cancelDraft=()=>{if(savingRef.current)return;if(isNew)setSelected(entries.some(e=>e.id===previousSelection.current)?previousSelection.current:(entries[0]?.id??''));setDraft(null);};
 const addPrompt=()=>{if(savingRef.current||draft||coverBusy||referenceBusy||batch.active)return;setQuery('');previousSelection.current=selected;draftOriginal.current=null;const entry:Entry={id:crypto.randomUUID(),name:'',content:'',category:'all'};setDraft(entry);setSelected(entry.id);};
 useEffect(()=>{if(isNew){ref.current?.querySelector('nav')?.scrollTo({top:0});ref.current?.querySelector<HTMLInputElement>('[data-prompt-name]')?.focus({preventScroll:true});}},[isNew]);
 const commitDraft=async(saveAs=false)=>{
   if(addingCategory||savingRef.current||coverBusy||referenceBusy||!draft||!draft.name.trim()||!draft.content.trim())return;
   startSaving();
   try{
   const savedCategory=draftCategory;
   const name=draft.name.trim();
   const original=entries.find(entry=>entry.id===draft.id);
   // Keep the automatic suffix inside the 50-character title limit.
   const savedName=saveAs&&name===original?.name.trim()
     ? promptCopyName(name,locale):name;
   // Save As creates an independent text record without inheriting pin state.
   const entry:Entry=saveAs
     ? {id:crypto.randomUUID(),name:savedName,content:draft.content,coverUrl:draft.coverUrl,referenceImages:draft.referenceImages?.map(image=>({...image})),category:savedCategory}
     : {...draft,name:savedName,category:savedCategory};
   const next=saveAs?[entry,...entries]:entries.some(e=>e.id===entry.id)
     ? entries.map(e=>e.id===entry.id?entry:e):[entry,...entries];
   const originalBaseline=draftOriginal.current;
   const baselineEntry=originalBaseline?{...originalBaseline,category:resolveCategory(originalBaseline.category)}:originalBaseline;
   const baseline=!saveAs&&baselineEntry?[...entries.filter(item=>item.id!==draft.id),baselineEntry]:entries;
   const result=await onStore(next,baseline,{locale});
   if(!result.ok){notify(result.message, 'error');return;}
   setQuery('');setCategory(activeCategory==='all'?'all':entry.category??'all');setSelected(entry.id);setDraft(null);
   requestAnimationFrame(()=>ref.current?.querySelector('[data-selected="true"]')?.scrollIntoView({block:'nearest'}));
   }finally{finishSaving();}
 };

 const sorted=[...entries].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
 const listed=isNew?[draft!,...sorted]:sorted.map(entry=>draft&&draft.id===entry.id?draft:entry);
 const removeEntry=async(id:string)=>{
   if(savingRef.current||(addingCategory&&draft?.id===id))return;
   startSaving();
   try{
     const next=entries.filter(e=>e.id!==id);const result=await onStore(next);
     if(!result.ok){notify(result.message, 'error');return;}
     if(selected===id){setSelected([...next].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned))[0]?.id??'');setDraft(null);}
   }finally{finishSaving();}
 };
 const moveEntry=async(category:string)=>{
   if(!menu||savingRef.current||batch.busy)return;
   const id=menu.entry.id;
   startSaving();
   try{
     const result=await applyPromptBatch([id],{type:'move',category,categoryIdentity:categoryIdentities?.[category]},locale);
     if(!result.ok){notify(result.message,'error');return;}
     const destination=result.category??category;
     if(draftOriginal.current?.id===id)draftOriginal.current={...draftOriginal.current,category:destination};
     setDraft(previous=>previous?.id===id?{...previous,category:destination}:previous);
   }finally{finishSaving();}
 };
 const togglePin=async()=>{
   if(savingRef.current||!menu)return;
   const entry=entries.find(e=>e.id===menu.entry.id);if(!entry)return;
   const pinned=!entry.pinned;
   const updated={...entry,pinned};
   // Most recently pinned goes first, including ahead of older pinned entries.
   const rest=entries.filter(e=>e.id!==entry.id);
   const next=pinned?[updated,...rest]:[...rest.filter(e=>e.pinned),updated,...rest.filter(e=>!e.pinned)];
   startSaving();
   try{
   const result=await onStore(next);
   if(!result.ok){notify(result.message, 'error');return;}
   if(result.ok){
     if(draft?.id===entry.id)setDraft({...draft,pinned});
     setMenu(null);
     requestAnimationFrame(()=>ref.current?.querySelector('nav')?.scrollTo({top:0}));
     notify(pinned?'已置顶':'已取消置顶', 'success');
   }
   }finally{finishSaving();}
 };
 const visible=listed.filter(e=>(e.id===draft?.id||activeCategory==='all'||e.category===activeCategory)&&(e.name+' '+e.content).toLowerCase().includes(query.toLowerCase()));
 const batch=usePromptBatch(visible,locale,categoryIdentities,message=>notify(message,'error'));
 const busy=saving||batch.busy;
 const batchEntryDisabled=!!draft||coverBusy||referenceBusy||busy||entries.length===0;
 const startBatch=()=>{
   if(batchEntryDisabled)return;
   setMenu(null);
   setQuery('');
   batch.start();
 };
 const close=()=>{if(!savingRef.current&&!batch.busy)onClose();};
 const current=visible.find(e=>e.id===selected)??visible[0];
 const activeId=draft?.id??current?.id;
 const isEmpty=visible.length===0&&!draft;
 return <dialog ref={ref} data-overlay data-select-popup className="prompt-library" data-phase={phase} inert={phase==='exit'} aria-label={t('提示词库')} aria-busy={busy} onCancel={e=>{
   if(e.target!==e.currentTarget)return;
   e.preventDefault();e.stopPropagation();
   if(savingRef.current||batch.busy)return;
   if(batch.active)batch.done();else close();
 }}>
 <aside><PromptLibraryNavigation categories={categoryOptions} categoryIdentities={categoryIdentities} value={activeCategory} locale={locale} query={query} onQueryChange={value=>{if(busy)return;if(batch.active&&value!==query)batch.clear();setQuery(value);setMenu(null);}}
 disabled={coverBusy||referenceBusy||busy} addingPromptDisabled={!!draft||busy||batch.active} onAddPrompt={addPrompt}
 batchActive={batch.active} batchEntryDisabled={batchEntryDisabled} onStartBatch={startBatch}
 onChange={value=>{if(busy)return;if(batch.active&&value!==activeCategory)batch.clear();setCategory(value);setSelected('');setDraft(null);setMenu(null);}}
 onCreateCategory={name=>createCategory(name,locale)} onCategoryCreated={setCategory} onOpenManageCategories={cancelDraft} onManageCategories={changes=>manageCategories(changes,locale)}/>
 <nav id={listId}>{visible.map(entry=>{
   const card=<div className="prompt-list-card" key={entry.id} data-selected={activeId===entry.id}>
     <button className="prompt-card-select" disabled={busy} aria-pressed={activeId===entry.id} onClick={()=>{if(busy)return;setSelected(entry.id);if(entry.id!==draft?.id)setDraft(null);}}>
       {entry.coverUrl&&<span className="prompt-list-cover"><img src={entry.coverUrl} alt="" loading="lazy" decoding="async"/></span>}
       <span className="prompt-card-context"><strong>{entry.pinned&&<span className="prompt-pinned-tag">{t('置顶')}</span>}<span className="prompt-card-title">{entry.name||'Untitled'}</span></strong><p>{entry.content||t('请输入提示词内容...')}</p></span>
     </button>
     {!batch.active&&entries.some(e=>e.id===entry.id)&&<IconButton size="xs" icon="library-promptMore" className="prompt-card-more" disabled={saving} title={t("更多")} aria-label={`${t('更多操作')} · ${entry.name||'Untitled'}`} aria-haspopup="menu" aria-expanded={menu?.entry.id===entry.id} onClick={e=>{if(!savingRef.current)setMenu(menu?.entry.id===entry.id?null:{entry,anchor:e.currentTarget});}}/>}
   </div>;
   return <PromptBatchRow key={entry.id} active={batch.controlsVisible} label={entry.name||'Untitled'} checked={batch.checked.has(entry.id)} disabled={busy} onChange={()=>batch.toggle(entry.id)}>
     {card}
   </PromptBatchRow>;
 })}{!visible.length&&entries.length>0&&<p className="prompt-empty">{t('没有匹配的提示词')}</p>}</nav>
 <PromptBatchFooter active={batch.controlsVisible} locale={locale} categories={categoryOptions}
   selectedCount={batch.checked.size} visibleCount={visible.length}
   allSelected={visible.length>0&&batch.checked.size===visible.length}
   mixed={batch.checked.size>0&&batch.checked.size<visible.length} disabled={busy}
   onToggleAll={batch.toggleAll} onSend={batch.send} onDelete={batch.remove} onDone={batch.done}/>
 </aside>
 {menu&&!busy&&!batch.active&&<PromptCardMenu anchor={menu.anchor} pinned={!!menu.entry.pinned} locale={locale} categories={categoryOptions}
   onClose={()=>setMenu(null)} onPin={togglePin} onMove={moveEntry} onDelete={()=>void removeEntry(menu.entry.id)}/>}

 <section className={isEmpty?'prompt-library-initial':undefined} data-node-id={isEmpty?'77:6119':undefined}><header>{!isEmpty&&<h2>{isNew?t('新增提示词'):draft?t('编辑提示词'):t('提示词详情')}</h2>}<IconButton size="m" icon="close" aria-label={t('关闭')} disabled={busy} onClick={close}/></header>
 <div className="prompt-library-body">{isEmpty?<div className="prompt-library-empty-state" data-node-id="77:6127"><div className="prompt-library-empty-content"><img src="/assets/design-workbench/prompt-library-empty.png" alt="" width={128} height={128}/><h3>{t('暂无数据')}</h3><p>{t('当前没有可展示的内容')}</p></div><Button variant="primary" size="s" disabled={busy||batch.active} onClick={addPrompt}>{t('新增提示词')}</Button></div>:draft?<><label><span>{t('提示词标题')}<em className="prompt-required">*</em></span><div className="prompt-edit-title"><input data-prompt-name aria-label={t('编辑提示词名称')} placeholder={t('请输入名称')} required maxLength={50} disabled={saving} value={draft.name} onChange={e=>{if(!savingRef.current)setDraft({...draft,name:e.target.value});}}/><span>{draft.name.length}/50</span></div></label><PromptCategoryField onAddingChange={setAddingCategory} key={`category-${draft.id}`} categories={fieldCategoryOptions} value={draftCategory} locale={locale} disabled={coverBusy||referenceBusy||saving} onChange={category=>setDraft(previous=>previous?{...previous,category}:null)} onCreateCategory={name=>createCategory(name,locale)}/><PromptCoverField key={`cover-${draft.id}`} disabled={saving} value={draft.coverUrl} uploads={uploads} onUpload={onUpload} onChange={coverUrl=>setDraft(previous=>previous?{...previous,coverUrl}:previous)} onBusy={setCoverBusy} onNotify={notify}/><div className="prompt-content-edit"><span>{t('提示词内容')}<em className="prompt-required">*</em></span><div className="prompt-edit-content"><PromptReferenceImages key={`references-${draft.id}`} images={draft.referenceImages} locale={locale} uploads={uploads} onUpload={onUpload} disabled={saving||coverBusy} onBusy={setReferenceBusy} onNotify={notify} onChange={referenceImages=>setDraft(previous=>previous?{...previous,referenceImages}:previous)}/><textarea aria-label={t('编辑提示词内容')} placeholder={t('请输入提示词内容...')} required maxLength={draftMaxLength} disabled={saving} value={draft.content} onChange={e=>{if(!savingRef.current)setDraft({...draft,content:e.target.value});}}/><span>{draft.content.length}/{draftMaxLength}</span></div></div></>:current?<><div className="prompt-detail-card"><div className="prompt-detail-heading"><PromptCategoryBadge category={current.category} locale={locale}/><h3>{current.name}</h3></div>{current.coverUrl&&<PromptDetailCover src={current.coverUrl} alt={t("封面图")} locale={locale}/>}<div className="prompt-detail-body"><PromptReferenceImages key={current.id} images={current.referenceImages} locale={locale}/><p className="prompt-detail-content">{current.content}</p></div></div></>:<p className="prompt-empty">{t('选择或新增一条提示词')}</p>}</div>
 {!isEmpty&&<footer>{draft?<>{!isNew&&<Button variant="outline" className="prompt-delete" size="m" disabled={saving||addingCategory} onClick={()=>removeEntry(draft.id)}><Icon name="library-promptTrash" size={20}/>{t('删除')}</Button>}<Button variant="secondary" size="m" disabled={saving} onClick={cancelDraft}>{t('取消')}</Button>{!isNew&&<Button variant="secondary" size="m" disabled={addingCategory||saving||coverBusy||referenceBusy||!draft.name.trim()||!draft.content.trim()} onClick={()=>commitDraft(true)}>{t('另存为')}</Button>}<Button variant="primary" size="m" disabled={addingCategory||saving||coverBusy||referenceBusy||!draft.name.trim()||!draft.content.trim()} onClick={()=>commitDraft()}>{t('保存')}</Button></>:<>{onApply&&!!current?.referenceImages?.length&&<PromptReplaceNotice locale={locale}/>}<Button variant="outline" size="m" disabled={!current||busy||batch.active} onClick={()=>{if(current&&!savingRef.current){draftOriginal.current=current;setSelected(current.id);setDraft(current);}}}><Icon name="library-promptEdit" size={20}/>{t('编辑')}</Button>{onApply?<><Button variant="secondary" size="m" disabled={!current||busy||batch.active} onClick={()=>{if(current)onApply(current.content,'append',current.referenceImages);}}>{t('在已有输入后插入')}</Button><Button variant="primary" size="m" disabled={!current||busy||batch.active} onClick={()=>{if(current)onApply(current.content,'replace',current.referenceImages);}}>{t('应用并覆盖原文')}</Button></>:<Button variant="primary" size="m" disabled={!current||busy||batch.active} onClick={async()=>{if(!current)return;try{await copyPromptToClipboard(current.content,current.referenceImages);notify("提示词已复制", 'success');}catch{notify("复制失败，请重试", 'error');}}}><Icon name="generation-record-imgLeftIcon2" size={20}/>{t("复制提示词")}</Button>}</>}</footer>}</section></dialog>;
}
