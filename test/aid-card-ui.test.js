import test from 'node:test';
import assert from 'node:assert/strict';
import {fillText,renderInviteCard} from '../public/aid-card-ui.js';

test('Kad jemputan: pemegang tempat, huruf tebal, teks dilepaskan dan hanya tarikh agihan dicetak',()=>{
 assert.equal(fillText('Agihan {agihan}\n**Penting** <b>x</b>',{agihan:'Zakat & Fitrah'}),'Agihan Zakat &amp; Fitrah<br><b>Penting</b> &lt;b&gt;x&lt;/b&gt;');
 const settings={orgName:'MASJID <RAHMANI>',address:'Kampung Sadek',contact:'',numberLabel:'No. Siri',heading:'{agihan}',greeting:'Dengan hormatnya',invitation:'dijemput hadir',timeNote:'(sila tepati masa)',note:'Bawa **kad ini**',signLabel:'Disahkan oleh:'};
 const campaign={title:'Zakat Fitrah',cardTitle:'Penyampaian Wang Zakat 1446H',provider:'Zakat',startDate:'2026-03-29',endDate:'2026-04-02',location:'Masjid',eventTime:'1.15 petang'};
 const html=renderInviteCard({settings,logos:{left:{version:'abc'},right:null}},campaign,{number:7,recipientName:'Ali <script>',recipientIdentificationNumber:'800101-02-1234',zoneCode:'A',zoneName:''});
 assert.match(html,/MASJID &lt;RAHMANI&gt;/);assert.match(html,/\/api\/aid-card-settings\/logo\/left\?v=abc/);assert.doesNotMatch(html,/logo\/right/);
 assert.match(html,/No\. Siri: <b>7<\/b>/);assert.match(html,/<h2>Penyampaian Wang Zakat 1446H<\/h2>/);assert.match(html,/Ali &lt;script&gt;/);
 assert.match(html,/29\/03\/2026/);assert.doesNotMatch(html,/02\/04\/2026/,'tarikh akhir tuntutan tidak dicetak');
 assert.match(html,/1\.15 petang \(sila tepati masa\)/);assert.match(html,/Bawa <b>kad ini<\/b>/);
 const plain=renderInviteCard({settings:{...settings,orgName:'',address:'',numberLabel:''},logos:{}},{...campaign,cardTitle:''},{number:1,recipientName:'Abu'});
 assert.match(plain,/<header><b>Zakat<\/b>/,'tanpa kepala surat guna pemberi');assert.match(plain,/<h2>Zakat Fitrah<\/h2>/);assert.doesNotMatch(plain,/No\. Siri/);
});
