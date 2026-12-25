/** The original Solid demo calls these skins Default, Neutral, Soft and Terminal. */
export const skinIds = ['default', 'neutral', 'soft', 'terminal', 'vintage-cinema'];
const names = {default:'Default',neutral:'Neutral',soft:'Soft',terminal:'Terminal', 'vintage-cinema':'Vintage Cinema'};
export const skinPicker = () => '<label class="skin-picker"><span>Style</span><span class="skin-select"><select data-kit-skin aria-label="Component style">'+skinIds.map(id=>'<option value="'+id+'">'+names[id]+'</option>').join('')+'</select><svg aria-hidden="true" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m3 4.5 3 3 3-3"/></svg></span></label>';
