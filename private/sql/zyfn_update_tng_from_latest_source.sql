-- Incremental TNG update from the user-confirmed Downloads/data.txt.
-- 2539 existing transactions matched exactly; 3 source-type direction corrections.
-- 215 genuinely additional source occurrences. No inferred GO+ debits, transfers or FD links.
-- 6 new/updated monthly checkpoints; values remain provisional.
-- Run this for the existing database instead of rerunning the full TNG history import.
-- Existing amounts and printed balances stay untouched. Conflicts abort the entire transaction.
begin;
select set_config('zyfn.actor','tng-original-source-update',true);
select set_config('zyfn.reason','Add missing transactions from latest user-confirmed original text',true);
create temporary table tng_source_txns (
  sub_account_id bigint,date date,posted_date date,time timestamptz,sort_no bigint,type text,
  description text,detail text,direction text,amount numeric(20,4),balance numeric(20,4),bank_ref text,import_key text primary key
) on commit drop;
insert into tng_source_txns values
(5,'2026-09-01',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0006,7.9700,null,'tng-source:01f867095d2ad1751b047c8542f352b60f9446e0ce13d3a9cbf715a631e466d4:1'),
(4,'2026-09-02',null,null,1,'transfer','DUITNOW_RECEIVEFROM','From VEFROM OOI CHIN PING','in',50.0000,50.0000,null,'tng-source:4230daa0ef1ebb73b1880decb5b96e65d44ddbcb876f5c45fd6640320a38e887:1'),
(4,'2026-09-02',null,null,2,'transfer','GO+ Cash Out','To TNG GO+','out',50.0000,0.0000,null,'tng-source:695eba10bcdf7ab96980ba7c28d4d39c95642b690c98c075666c0f22406cc411:1'),
(4,'2026-09-02',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',15.0000,15.0000,null,'tng-source:875385bad6d177b567246469ba50d18fe9c056b67e4d15c4f13831a14e08aa53:1'),
(4,'2026-09-02',null,null,4,'transfer','Transfer to Wallet','To Fund Transfer','out',15.0000,0.0000,null,'tng-source:3820733bee33324e3502b215ba438db7626d6dde81c8d1758fd734a2e4e30d29:1'),
(4,'2026-09-02',null,null,5,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',7.9900,7.9900,null,'tng-source:494f4f8ed68a234f89d2679b9073301095e3de87e54721079bd1a2658064c4a5:1'),
(4,'2026-09-02',null,null,6,'purchase','TNGOW3MY1','Payment to QSR STORES SDN BHD','out',7.9900,0.0000,null,'tng-source:f6e91e0cdf70ef8c8bdacb4d6adf61680f0d3d4f0856627dcc9ba410490b1493:1'),
(5,'2026-09-02',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0006,7.9700,null,'tng-source:271f13dfff6bd272e3be530ef8fcc5ea284dcb9f0da1ff90bb04688f8f7b6f6c:1'),
(5,'2026-09-02',null,null,2,'transfer','GO+ Cash In','From TNG eWallet','in',50.0000,57.9700,null,'tng-source:3be49dc7d8c9a26f10b1cefa25cd6d5361576bb0c09c91a5aaf7a208f3f2d9b2:1'),
(5,'2026-09-03',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0029,34.9800,null,'tng-source:7609dbb6ccc2beee1c633c2d8dd1fd59a53d75868a99c507f152b62995d1c479:1'),
(5,'2026-09-04',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0029,34.9800,null,'tng-source:5165f56aa66945e040458bbecb0911d1fc7c472660db6d4869c9a55fad615b65:1'),
(5,'2026-09-05',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0029,34.9900,null,'tng-source:0e7a98ffa73ef025896e2655ae1686d83f5345de7682ae7cee38c60968e9b2fc:1'),
(4,'2026-09-06',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',3.0000,3.0000,null,'tng-source:c29e6095509cb9e4d89d2dddd7e71743bca6e7e0b24ca431231695a0c721958c:1'),
(4,'2026-09-06',null,null,2,'purchase','TNGOW3MY1','Payment to Sunway Integrated Parking Sdn Bhd','out',3.0000,0.0000,null,'tng-source:353b7dd728cf3220895b284796c9acbe6256d9de01e1300f59b87fbd617cb9c2:1'),
(5,'2026-09-06',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0029,34.9900,null,'tng-source:566186a849840b17cde85ada6046027ebea01183059bd32b56fd51d75322c56c:1'),
(5,'2026-09-07',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0026,31.9900,null,'tng-source:60155b142f71a74a02086bc17eafc39904ce7e78b53b352b1c8dfcfa229f986e:1'),
(5,'2026-09-08',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0026,31.9900,null,'tng-source:71f133e792a6b0de021be7eef3cb0890988e4c6ee81557386797c6bed23458b1:1'),
(5,'2026-09-09',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0026,32.0000,null,'tng-source:09fba9f70cf403a696b57b46b33c744bede5deeeb6a2f994b3453f91e2341be8:1'),
(4,'2026-09-10',null,null,1,'refund','Refund','Refund from PINDUODUO','in',23.9100,23.9100,null,'tng-source:2b7d75ef2cfdee083e775f228503df6862912c2b9b7bba9f083ef2da2c896c11:1'),
(4,'2026-09-10',null,null,2,'transfer','GO+ Cash Out','To TNG GO+','out',23.9100,0.0000,null,'tng-source:d33f9fdabfe6d5e2402881ed77354863734b55b99f151965cdde0b89192b5f9c:1'),
(5,'2026-09-10',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0026,32.0000,null,'tng-source:74166e867bdea94d9eee83711072bedc715a33a0d1419cfe7bd77ea3bb8d407a:1'),
(5,'2026-09-10',null,null,2,'transfer','GO+ Cash In','From TNG eWallet','in',23.9100,55.9100,null,'tng-source:89a214f13a0a535d94b67bd769fc9105527a47192ed935499920e234ae41abc0:1'),
(4,'2026-09-11',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',9.0000,9.0000,null,'tng-source:8576195a9142e16561cf7f8ab9c0d697c47b1e25cc08f0a51969b56e9e98c344:1'),
(4,'2026-09-11',null,null,2,'transfer','Transfer to Wallet','To TAN POH TIN','out',9.0000,0.0000,null,'tng-source:d47220ec3d0f663a4225e7b007ebfc9f65fb014a39816f7aa8b00e32b75d5589:1'),
(4,'2026-09-11',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',6.5000,6.5000,null,'tng-source:ad167caceee14e9607ab43bba44a6dd73da7bdac600d4529002ffe2d000803ad:1'),
(4,'2026-09-11',null,null,4,'transfer','Transfer to Wallet','To OOI CHIEW MEI','out',6.5000,0.0000,null,'tng-source:66826a2e107bcfda6bb27b16419917c81a51a3cd2134849bfd85b36598468987:1'),
(5,'2026-09-11',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0026,55.9100,null,'tng-source:66134282d5ea4111bec8d813308bf6484ee7cd5733b779874fc25be7e3ef615e:1'),
(4,'2026-09-12',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:cf35923ec9b8e62a1b2f487d7c48ebc23a25f7600c221f5d5bb1ed2685418569:1'),
(4,'2026-09-12',null,'2026-09-12T00:29:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JAWI 12/09/2026 08:29 AM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:947701638276e57fd599f317ee5f42dc65a74f1b3445ea7fe94ca7ec882075e2:1'),
(4,'2026-09-12',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',4.8000,4.8000,null,'tng-source:76db54f99faf79586e93dd4411f3c215a9ad96e204a9b348a82ca77692be1c84:1'),
(4,'2026-09-12',null,null,4,'purchase','TNGOW3MY1','Payment to MR DIY (KK) Sdn Bhd','out',4.8000,0.0000,null,'tng-source:ce899d84e2e17d2427970382aaabd8fe6b1e6d056114a66a3d7a005b0cdfcfde:1'),
(5,'2026-09-12',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0039,40.4200,null,'tng-source:9c787244de261907c6adfc7221d24eecc39188e136b5d3a7dbd4bf0d311a12d5:1'),
(4,'2026-09-13',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:f350725994f919d9a686e1ff7a24a15c7365787f00282ad08456e2c9d26dadf9:1'),
(4,'2026-09-13',null,'2026-09-13T06:51:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JURU 13/09/2026 02:51 PM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:8fb0ae6e051b84bf056fc77c7ae3680196af42b5cdd4739fa1cd1d8e5d410a7e:1'),
(4,'2026-09-13',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',1.7500,1.7500,null,'tng-source:55d14ee7d7e3eec588708157c9ee323f4b99c4af1ff023b6ac5fe0e259f7a590:1'),
(4,'2026-09-13',null,'2026-09-13T08:20:00.000Z',4,'transport','TNGOW3MY1 PLUS - BANDAR CASSIA ARAH BATU KAWAN','Payment to PLUS - BANDAR CASSIA ARAH BATU KAWAN','out',1.7500,0.0000,null,'tng-source:6dabff0da5da8b87650a33ee60396700d564fe03cd3da86d5a46612c42eec0d9:1'),
(4,'2026-09-13',null,null,5,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',1.7500,1.7500,null,'tng-source:058fe1a0c643da67053ea24237c9e0ded6c2b452b39658cd710a23b11ea11dc0:1'),
(4,'2026-09-13',null,'2026-09-13T11:51:00.000Z',6,'transport','TNGOW3MY1','Payment to PLUS - JURU 13/09/2026 07:51 PM RM1.75 RM0.00','out',1.7500,0.0000,null,'tng-source:6dabff0da5da8b87650a33ee60396700d564fe03cd3da86d5a46612c42eec0d9:2'),
(5,'2026-09-13',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0028,33.3200,null,'tng-source:ff7719a99d566ef68e5b8383053310c23b144e5a419abc95b9849c776ed81708:1'),
(5,'2026-09-14',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0026,27.5200,null,'tng-source:afe6c2992efc26d7a75b9f69bb2c1d602418844a8a04c45d5dbebf01a40242a0:1'),
(5,'2026-09-15',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0023,27.5200,null,'tng-source:cbf15bdcb188892d590187e810bdb8221d13d8c2c15dce860f55e2007337b9f4:1'),
(5,'2026-09-16',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0023,27.5300,null,'tng-source:78ae8d42131d0869eeff493eac6c0056e4e0b26d872ef57c84d7a17caab69e43:1'),
(5,'2026-09-17',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0023,27.5300,null,'tng-source:aab3847533bb27e9beddc01d353137742ff236891ee8b2be461e6fa3d953379f:1'),
(5,'2026-09-18',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0023,27.5300,null,'tng-source:3c11cbb3b4c213c091f529c2be396ad2dc0f28e3fcdf0a8056844224a2398c3f:1'),
(4,'2026-09-19',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:e970003791fe655b8f430c2d2ca6f21b810ca141062218199e5bcff9d47ede37:1'),
(4,'2026-09-19',null,'2026-09-19T00:25:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JAWI 19/09/2026 08:25 AM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:92a05fcd030022a2ec4d346d1e9e859788c40a571de05b8a5bc7e7aad42a1976:1'),
(4,'2026-09-19',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',6.5000,6.5000,null,'tng-source:16d1cfe287ec8b53a802be588deaf19c8365dd772851bde59fb495701c96841a:1'),
(4,'2026-09-19',null,null,4,'purchase','TNGOW3MY1','Payment to MR DIY (KK) Sdn Bhd','out',6.5000,0.0000,null,'tng-source:1e24b0707d2467486e8168dded0aa4749a3b211fdeb56601bcec59f87c6eca10:1'),
(5,'2026-09-19',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0023,27.5300,null,'tng-source:eb0ecc4ae18fb26f27e2f7fdb434204966417ff4f9c9077a3e982ca2838f15a9:1'),
(4,'2026-09-20',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:ff3b152044913dd796b14b29683dd6e43299078fefbe7fe02fd712c5a7ee3d09:1'),
(4,'2026-09-20',null,'2026-09-20T07:05:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JURU 20/09/2026 03:05 PM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:47f53d9912e635db47498ed8dd1fd2529109027bfde626f520a3d15835daea03:1'),
(5,'2026-09-20',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0015,18.7300,null,'tng-source:914bfe5494d67eb132f7b1f75f5a580f042aadba8ea450562e73d26330215a84:1'),
(4,'2026-09-21',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',10.0000,10.0000,null,'tng-source:d57343f18f6849f090d3490c403cce1e96eb5912419a87c4213c32711e0d6fb5:1'),
(4,'2026-09-21',null,null,2,'purchase','TNGOW3MY1','Payment to HEITECH PADU BERHAD','out',10.0000,0.0000,null,'tng-source:bc851c3a51ff4d9c9a4f0e65e1c403e0c3ecd92a0a6127fc79061e762bc471f8:1'),
(5,'2026-09-21',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0013,16.4400,null,'tng-source:579430f7f93acf55a37b88c90629ad4d7f0f67a6f40ae3016a9c74d373116020:1'),
(4,'2026-09-22',null,null,1,'transfer','DUITNOW_RECEIVEFROM','From VEFROM OOI CHIN PING','in',50.0000,50.0000,null,'tng-source:32834bf1b5e6c43a6801b5f8a5e88eeef3486e09930fe4cbc2d805ad923d9c95:1'),
(4,'2026-09-22',null,null,2,'transfer','GO+ Cash Out','To TNG GO+','out',50.0000,0.0000,null,'tng-source:edef6dc8d98c0c60bf5f330fda45c40a3f5bb0e94a43250ede6224bb43b47878:1'),
(5,'2026-09-22',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0005,6.4400,null,'tng-source:483fd29cd0a2292381e998def1bd2740682076dc30c1a2ac81681328f833bdf4:1'),
(5,'2026-09-22',null,null,2,'transfer','GO+ Cash In','From TNG eWallet','in',50.0000,56.4400,null,'tng-source:30293ffd6ad414706626af438e258562db5480783bb8179f6df4f2bdd9640d11:1'),
(5,'2026-09-23',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0005,56.4400,null,'tng-source:a5ae10dbcb549996616c6c9256402efd8d983897002ffaa6910a9bc6e5f76470:1'),
(4,'2026-09-24',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',23.7100,23.7100,null,'tng-source:b811df8a641350d17351e744c1805910e799e57f29e0840c25bfa8b611475421:1'),
(4,'2026-09-24',null,null,2,'purchase','TNGOW3MY1','Payment to GWP','out',23.7100,0.0000,null,'tng-source:2ca1c6c618aed039d2456ca1aaee39183d799797554f1b72edef0394e865dc89:1'),
(5,'2026-09-24',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0047,56.4400,null,'tng-source:075bfed74e467a5e4b791dbeeac6af0e8def7cd0e155abc81bdefc82039aecb7:1'),
(4,'2026-09-25',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:46ca2aa77e5f1bad44735a4c9fdc2d1ba8c8f99487dbc58ee2ec2411b2eda716:1'),
(4,'2026-09-25',null,'2026-09-25T11:26:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JAWI 25/09/2026 07:26 PM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:d8e9a8d59d2150dcf1297aed89c4a5339be50883637d33a2498bef74c0cae86d:1'),
(5,'2026-09-25',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0047,32.7400,null,'tng-source:296a4e99ecfd342cb90ae0bd2601dca6bd5a5f48e47fa1438c33e3eaf40a88b7:1'),
(5,'2026-09-26',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0027,30.4400,null,'tng-source:bf17cbde4a0170b51147a8cd69f6e94d1291ede6822236395e06f3a79b4f1e72:1'),
(4,'2026-09-27',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:f0529bc74f0eec99e9aa8f3444b335b634723f30f5a65c3c90fabbad7b60696b:1'),
(4,'2026-09-27',null,'2026-09-27T04:17:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JURU 27/09/2026 12:17 PM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:d62c36b2afa1f1663264291cb1cf4fcf4ed777a62cd70ea181f80d67b31bc2a2:1'),
(5,'2026-09-27',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0025,30.4400,null,'tng-source:e52fc86dc585b319308aa951f00f2c87b826aa87d6d9075205fb8e9cce9c9bea:1'),
(4,'2026-09-28',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',10.9000,10.9000,null,'tng-source:6544f51603e1f5b99a7c3d4a667e45342647cf48437d7ca6b4c11a14814293cb:1'),
(4,'2026-09-28',null,null,2,'transfer','Transfer to Wallet','To ALISTER TEH JIN MING','out',10.9000,0.0000,null,'tng-source:680348399b01d136847f893ce841c572775244ce9839cdecc8fbae7e7d847123:1'),
(4,'2026-09-28',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',6.9900,6.9900,null,'tng-source:c482df393544003ad60f0ec4c2852db8b1a026154e757dd3e2935dc158f0f554:1'),
(4,'2026-09-28',null,null,4,'purchase','TNGOW3MY1','Payment to QSR STORES SDN BHD','out',6.9900,0.0000,null,'tng-source:7e21695d9ee4be6f68d3731ac1f61fd2c9afdc1eae31448f7c396db5f2a50660:1'),
(5,'2026-09-28',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0023,28.1400,null,'tng-source:d948acb182eb95be1fb25774f6c6bab4fe448b2d07fdcc9880b163f94e49101b:1'),
(4,'2026-09-29',null,null,1,'transfer','Receive from Wallet','From ONG CHUN ZHAO','in',14.0000,14.0000,null,'tng-source:dfe7dcab64bb60534234524d0c0ae635f34a43141e86dd7bbfff9aaf76e76fd8:1'),
(4,'2026-09-29',null,null,2,'transfer','GO+ Cash Out','To TNG GO+','out',14.0000,0.0000,null,'tng-source:9b009dc39767dd7dcc479bfbf2af7a8593c8dba82775eb8ca04597b6d7e4a637:1'),
(5,'2026-09-29',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0014,10.2600,null,'tng-source:de0c5af09e346bb645f91f8d4bec1fa85ac357976d07795a85397f39e49f3fdb:1'),
(5,'2026-09-29',null,null,2,'transfer','GO+ Cash In','From TNG eWallet','in',14.0000,24.2600,null,'tng-source:3a68eb28a57c22819e37ec91cbfb0af1fe91ee95d557017ef58795237717e457:1'),
(4,'2026-09-30',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',9.9900,9.9900,null,'tng-source:f666a95736502342bd2e98b51de118f5037c4a4a4fb979cf5e8f3ab94e94e9c6:1'),
(4,'2026-09-30',null,null,2,'purchase','TNGOW3MY1','Payment to QSR STORES SDN BHD','out',9.9900,0.0000,null,'tng-source:2ca0ea1b3cb4a1408bc8a00be8226122f6c31cffadb33790925bf4fa5d3ec7b5:1'),
(5,'2026-09-30',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0020,24.2600,null,'tng-source:c00cc37bdc74b34ba4b18b8d197ac04fbf167ddcd6976dffe95169d98973382e:1'),
(5,'2026-10-01',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0020,14.2700,null,'tng-source:48ad787a1eb20e490a133b6bc9afd7078dd6b1dfe08d9fe47733fc334dcb7e67:1'),
(4,'2026-10-02',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',9.0000,9.0000,null,'tng-source:b67466e4b23d89344798e57215aff303f695888e6376de7b909e32ccb7245ebd:1'),
(4,'2026-10-02',null,null,2,'transfer','Transfer to Wallet','To TAN POH TIN','out',9.0000,0.0000,null,'tng-source:1e16502123e693b56561836d636c979a193f8d8699a8b563978567372e70f61f:1'),
(4,'2026-10-02',null,null,3,'transfer','DUITNOW_RECEIVEFROM','From VEFROM OOI CHIN PING','in',50.0000,50.0000,null,'tng-source:653f75018575af4213d66c010f7de83f13df387251f9cf0dc141b3a8b3bf9e4c:1'),
(4,'2026-10-02',null,null,4,'transfer','GO+ Cash Out','To TNG GO+','out',50.0000,0.0000,null,'tng-source:27afd7b41b3aa0ac7172ff7c614c3bbb0225445b4873245a02c6c88840d40f9e:1'),
(4,'2026-10-02',null,null,5,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',6.0000,6.0000,null,'tng-source:c537bf5977f8c64560a2bd2e123bbc1a135afd17dabfc999d9410ec17a30143e:1'),
(4,'2026-10-02',null,null,6,'purchase','TNGOW3MY1','Payment to D SWIM ACADEMY SDN BHD','out',6.0000,0.0000,null,'tng-source:246e35c366860370b69d3675e3f66e36907e63e38a1ea8575fe114629ae8c40e:1'),
(5,'2026-10-02',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0012,14.2700,null,'tng-source:d6f90effc595b3688d39cd85e757e0b4dfe66cafc80e54cbb9af9109e8ad3810:1'),
(5,'2026-10-02',null,null,2,'transfer','GO+ Cash In','From TNG eWallet','in',50.0000,55.2700,null,'tng-source:a091165f1cc3c6a47c0acac391001ce38662be3858a49069363867d0efff0ddd:1'),
(4,'2026-10-03',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:77f8ed37b6142e071bdaf4361e15a08cb4661c0af6b473c98c351a3c2b4ad146:1'),
(4,'2026-10-03',null,'2026-10-03T00:17:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JAWI 03/10/2026 08:17 AM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:aa02ffde6eb5cefd3f912d4799ba11699c1acff33cc444a129160912d0de8bd6:1'),
(4,'2026-10-03',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',3.7500,3.7500,null,'tng-source:7d6b8754eb40bd761d949680228ceca717ab83b1a4aacf6d560174b4409ada37:1'),
(4,'2026-10-03',null,null,4,'purchase','TNGOW3MY1','Payment to TNGOW3MY1','out',3.7500,0.0000,null,'tng-source:1de6ee65b81797527d8cea5733faea34b21ca855f2ab0d585fb84f7ea6ce0afa:1'),
(5,'2026-10-03',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0004,49.2700,null,'tng-source:71aee509b0c01bad8ae22ebcdacd5c894c4eb36684a5bac8b4729d87b314c4db:1'),
(4,'2026-10-04',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:92f58392d04a6d3483bbe18cb7b71a72c110d42654187e471df22cfe231d274b:1'),
(4,'2026-10-04',null,'2026-10-04T03:48:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JURU 04/10/2026 11:48 AM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:2b6952a6b0dd07295c01cee9a49d917701cadb150d23c6bcc8e892b891e7e509:1'),
(4,'2026-10-04',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',6.3000,6.3000,null,'tng-source:c519c827132d680c6bed7d6ea9e3cac3d0d09ef03d171b57a45e2f3f06dcb4e2:1'),
(4,'2026-10-04',null,null,4,'purchase','TNGOW3MY1','Payment to Leomag Waffle Sdn Bhd','out',6.3000,0.0000,null,'tng-source:844565691e2a7a4d4d32543420cf464a32804008e1954ba771adc2cef2624049:1'),
(4,'2026-10-04',null,null,5,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',4.0000,4.0000,null,'tng-source:04c35babb8b57c99873e2420e52d646afd44abfc5848357ce2268ac491ab3695:1'),
(4,'2026-10-04',null,null,6,'purchase','TNGOW3MY1 ZENITH OTTO ASIA TRADING SDN. BHD.','Payment to ZENITH OTTO ASIA TRADING SDN. BHD.','out',4.0000,0.0000,null,'tng-source:52028bf366aafed4ba2c5925a9beb198ec17bc6ec21a0efb5645ab74e9d4aa67:1'),
(5,'2026-10-04',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0039,43.2300,null,'tng-source:789d373637c30f632cd4ed83583af8f8be5d6b3e4b47411b9aa9c83a79531606:1'),
(4,'2026-10-05',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',10.9000,10.9000,null,'tng-source:719821d1548d7b294da103e998ef63e64c51efb33badaf56c35789ba39bd81bb:1'),
(4,'2026-10-05',null,null,2,'transfer','Transfer to Wallet','To ALISTER TEH JIN MING','out',10.9000,0.0000,null,'tng-source:4500a9accf4fcf9a6b2ff2b490969f74b404f724d1c7320eaf2501d9559cfb81:1'),
(5,'2026-10-05',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0025,30.6300,null,'tng-source:29104a8e182123752b0a7ec1c4d912da1e9b1fd115aff83609462f4eb95a4850:1'),
(5,'2026-10-06',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0016,19.7300,null,'tng-source:5175354c4ad809c7b91819cd975f3694c874c52c76f02e423e8bcaed6e28e14d:1'),
(4,'2026-10-07',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',6.3000,6.3000,null,'tng-source:79692ffe9a5925ef59d0af73963d17da8335a656e0df9b98951a7af617f8639f:1'),
(4,'2026-10-07',null,null,2,'purchase','TNGOW3MY1','Payment to Leomag Waffle Sdn Bhd','out',6.3000,0.0000,null,'tng-source:538cdc20fd6871291c1f5628de3b853b9523956d567d5ed1e3df584e5b0ad4a9:1'),
(5,'2026-10-07',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0016,19.7300,null,'tng-source:6036731f9879f11f71748920f7a4eb0cfc96cbe678f3a8bcefd691e92189962e:1'),
(4,'2026-10-08',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.0000,2.0000,null,'tng-source:33dfe4577c3fb9e0ecd75c6f1ccbe250614d60173ecc032265cf7e1ce81a47c2:1'),
(4,'2026-10-08',null,null,2,'purchase','TNGOW3MY1','Payment to MAK YIM YOKE','out',2.0000,0.0000,null,'tng-source:04b32cc3103c9af141e725cec7220dda7711b443b5ecb1c1658b0589c1897274:1'),
(5,'2026-10-08',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0011,13.4300,null,'tng-source:e60461e3850825d3f3fedd618b04605f3252626ff516b989c8e8e218b54c2522:1'),
(5,'2026-10-09',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0009,11.4300,null,'tng-source:638f16bb537ed0378fac565678402bf238d1802c31adb2268118b39e04007590:1'),
(4,'2026-10-10',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:9fee4e571e3c6f79c0b066e551c7879a253e2292fcd4263dea9e6b8d72274863:1'),
(4,'2026-10-10',null,'2026-10-10T00:27:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JAWI 10/10/2026 08:27 AM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:9a70c06c2e84032bbc8627f62eaf07cb4db6ca57829f85a70137b07708e5e60b:1'),
(5,'2026-10-10',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0009,11.4300,null,'tng-source:c8e5e918b736aac17a47b133234dd96a43719c0207029f118f54bc7b2a33ebf9:1'),
(4,'2026-10-11',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:652fead026c787064117aca7fc94881133ddc100f3a2e89a2e95759bf8f31e1f:1'),
(4,'2026-10-11',null,'2026-10-11T04:03:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JURU 11/10/2026 12:03 PM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:b9fb374b3e24275d224857daf7eb8596a907703cdb742b54fb34301b4fa691f7:1'),
(4,'2026-10-11',null,null,3,'transfer','DUITNOW_RECEIVEFROM','From VEFROM OOI CHIN PING','in',50.0000,50.0000,null,'tng-source:6e6ee735fe5240baebdbcba9912001575c0f6ebd52a7e8ed3b7bd8bd60a62e42:1'),
(4,'2026-10-11',null,null,4,'transfer','GO+ Cash Out','To TNG GO+','out',50.0000,0.0000,null,'tng-source:a87433ab8645e0e29c7bbcfc753fa4f80f91ac9803f89ca7a98c7e5cb49e151e:1'),
(4,'2026-10-11',null,null,5,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',45.0000,45.0000,null,'tng-source:6d9f3a3aa9ec082d74590c8f487666b7f29cd439131a2bab23270cb32bbf7184:1'),
(4,'2026-10-11',null,null,6,'transfer','Transfer to Wallet','To Fund Transfer','out',45.0000,0.0000,null,'tng-source:af1ec7f807a9a8a040c97c28a003bad445c800198016173bdd7ab795af9ac0df:1'),
(5,'2026-10-11',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0007,9.1300,null,'tng-source:5a455c8d1de1dbf93abbc7892bf068a081ca46bc5f11fe5f0e9c6077a1c47b25:1'),
(5,'2026-10-11',null,null,2,'transfer','GO+ Cash In','From TNG eWallet','in',50.0000,56.8300,null,'tng-source:0350f5d494cdbc809af35752848fc8741b1b832e738b1a7421c007776fad4c35:1'),
(5,'2026-10-12',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0005,11.8300,null,'tng-source:1b4c5b65a69079359a73b770c23165c69665a429c629565e1753077577a52683:1'),
(4,'2026-10-13',null,null,1,'transfer','Receive from Wallet','From ONG CHUN ZHAO','in',14.0000,14.0000,null,'tng-source:cc1fe57a2e97ea2d25fa4e263d010f04265b99596b61c5a78061f39556402d8c:1'),
(4,'2026-10-13',null,null,2,'transfer','GO+ Cash Out','To TNG GO+','out',14.0000,0.0000,null,'tng-source:dcd94d6981ff87b6124d221dfc8c624f9ea695345b7999b8f192cd67f9440f6b:1'),
(4,'2026-10-13',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',1.0000,1.0000,null,'tng-source:8a987d608562c74dadb108990cb57fc2d7cf55be99906f08466dd8524a05ff00:1'),
(4,'2026-10-13',null,null,4,'transfer','Transfer to Wallet','To Fund Transfer','out',1.0000,0.0000,null,'tng-source:7739ebb3134d20f0c678f49e5f3fc47989b5fb0c8cfc65e4e5d908a3fbb83c8a:1'),
(4,'2026-10-13',null,null,5,'transfer','Receive from Wallet','From KHOR YING XIN','in',12.9900,12.9900,null,'tng-source:eb1252d07d329b88d4d14252b590c68c9124ce4f4ef042492d1034954737a529:1'),
(4,'2026-10-13',null,null,6,'transfer','GO+ Cash Out','To TNG GO+','out',12.9900,0.0000,null,'tng-source:864512918dae6e1ee22c738575f9ce4c3e5905ce18238424863484642f5b405f:1'),
(5,'2026-10-13',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0010,11.8400,null,'tng-source:8d149702e592963519b0ece29c48912bd0ed4a85c19eeef95c8b7ffb09140436:1'),
(5,'2026-10-13',null,null,2,'transfer','GO+ Cash In','From TNG eWallet','in',14.0000,25.8400,null,'tng-source:6dbe86d26260cc95600391cddb15b15368c1c3468b748c4623a6011747724b7f:1'),
(5,'2026-10-13',null,null,3,'transfer','GO+ Cash In','From TNG eWallet','in',12.9900,37.8300,null,'tng-source:8c826d65463e77df3fb390816e347c2a24a5b60598884a2df83770880cdb3ae8:1'),
(4,'2026-10-14',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',5.0000,5.0000,null,'tng-source:8c86cc8311e29a45e95043a9e46933f8695cf0ebaa7c8be4ad111cafbfd8a3a9:1'),
(4,'2026-10-14',null,null,2,'purchase','TNGOW3MY1','Payment to HEITECH PADU BERHAD','out',5.0000,0.0000,null,'tng-source:39be9e9a533e8c947ed7d71ca51846d03787a3ccb812d1b51aec863315dbd890:1'),
(4,'2026-10-14',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',6.0000,6.0000,null,'tng-source:333f8f2a728d6ad3141608ebdcf58ca895696b8a48a2bfed755c3b7390dfc9c6:1'),
(4,'2026-10-14',null,null,4,'transfer','Transfer to Wallet','To SAE LEE NAJU','out',6.0000,0.0000,null,'tng-source:42c2253949c7bf00126d2ac4aeff5386fa5a6cc510f75a668ff3c7f6ff256d8c:1'),
(5,'2026-10-14',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0021,37.8300,null,'tng-source:df32469757855a79a02cb1d7e3d9898334ab7bb7007aef32259ebe6854173fac:1'),
(4,'2026-10-15',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',6.3000,6.3000,null,'tng-source:6b5211755435e7827f70464f38f655ad35dc676eb82c7fd2bd7515d43f32c753:1'),
(4,'2026-10-15',null,null,2,'purchase','TNGOW3MY1','Payment to Leomag Waffle Sdn Bhd','out',6.3000,0.0000,null,'tng-source:c42b58b6c257a473eb4437c4824d854fc084b563017ba1a3ad58ca92f2dbba9e:1'),
(4,'2026-10-15',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',18.9700,18.9700,null,'tng-source:32b0554e37881d84bc407b0635d62c93bc2f9439f398b6baec6e988d87a24e98:1'),
(4,'2026-10-15',null,null,4,'purchase','TNGOW3MY1','Payment to GWP','out',18.9700,0.0000,null,'tng-source:8947b2e6c0cc0870bdbb740272b5dbf6b734e4b3735ea44092ded6d185d79162:1'),
(5,'2026-10-15',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0023,26.8300,null,'tng-source:fe53a592b83723eb38a6bacd32d3d40f8feda340675c5633b9a0dddb8050f8d0:1'),
(4,'2026-10-16',null,null,1,'transfer','DUITNOW_RECEIVEFROM','From VEFROM OOI CHIN PING','in',50.0000,50.0000,null,'tng-source:c5f285585749eb950a160e329794a00fb71a2d2dfb1781e341f3d0176dedfac6:1'),
(4,'2026-10-16',null,null,2,'transfer','GO+ Cash Out','To TNG GO+','out',50.0000,0.0000,null,'tng-source:8a79b1a89a65b7dbbc1e57ff715692e500e99b094a2c062725336226453903c3:1'),
(4,'2026-10-16',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',9.0000,9.0000,null,'tng-source:7e2e187039cc383d3d28e44b8d5e6215c729a9a417adf6e0ab5e8d8149895e2f:1'),
(4,'2026-10-16',null,null,4,'transfer','Transfer to Wallet','To TAN POH TIN','out',9.0000,0.0000,null,'tng-source:7e57f85361af4b7798942c633d6ae9383457a04b07ea30d61a5729a78f569ca1:1'),
(4,'2026-10-16',null,null,5,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',7.9900,7.9900,null,'tng-source:568c0faef86e60d1f9855a9735c9dd086465b061830c8931e22e28c521340a16:1'),
(4,'2026-10-16',null,null,6,'purchase','TNGOW3MY1','Payment to QSR STORES SDN BHD','out',7.9900,0.0000,null,'tng-source:a5a3fad91ff51b47065950f75ce63a7cf5e2d3e063a2d098c5113956b7f43c44:1'),
(5,'2026-10-16',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0017,1.5600,null,'tng-source:e652932b663fb88fe88bdd92972f6baec1459f8d0d214f182ab27cee2712880e:1'),
(5,'2026-10-16',null,null,2,'transfer','GO+ Cash In','From TNG eWallet','in',50.0000,51.5600,null,'tng-source:1383d7dbdea3b4f72be0bd1ae0fe07b5763af7a5745e63aa55cc12ee91adef19:1'),
(4,'2026-10-17',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:8772fc8b32ba0e698662aea740172728814392153d3c0eff836aa69ca33416f2:1'),
(4,'2026-10-17',null,'2026-10-17T00:52:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JAWI 17/10/2026 08:52 AM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:f1111e325a1274ce2fe3ad78b046782fcaabcb9a99f58859c892da527b04177e:1'),
(5,'2026-10-17',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0036,34.5800,null,'tng-source:d5e6e8d306c2e50a863010ba77c7545670bbff3ba824f76a77917fb6f8539f56:1'),
(4,'2026-10-18',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:e22d38abe575d31b039cf8c1e3b1164d9ebc47374cbe42ce66b3945c96c9af66:1'),
(4,'2026-10-18',null,'2026-10-18T02:39:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JURU 18/10/2026 10:39 AM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:92444e1364a630b9679c3335ade21e65d5a09207720d3bd903a077921b7bb8e1:1'),
(4,'2026-10-18',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',5.7400,5.7400,null,'tng-source:c0800a054a192e9ca778a6a85e2c8c1c10c32841d899058b60ed0fb126f040ac:1'),
(4,'2026-10-18',null,'2026-10-18T04:20:00.000Z',4,'transport','TNGOW3MY1','Payment to JPP - JAMBATAN PULAU PINANG 18/10/2026 12:20 PM RM5.74 RM0.00','out',5.7400,0.0000,null,'tng-source:ffc93f51c66613b9ce9c66a3107f0aeda478243e63c3b789478508f5608b44d8:1'),
(5,'2026-10-18',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0027,32.2800,null,'tng-source:09748a7334f3088d8db9efca86ba6873ccac8c4c311d2a6e7697186431a44507:1'),
(5,'2026-10-19',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0020,24.2400,null,'tng-source:41f71f92093c59ad6e6b5d5ecfb195a0492666db73fb150f4a80260f59d33ebb:1'),
(5,'2026-10-20',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0020,24.2400,null,'tng-source:44a02d74457b79f78d92185f35cb4a806e578bb4f3f907ffd64121df1fb231b2:1'),
(4,'2026-10-21',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',9.0000,9.0000,null,'tng-source:76164b9a8aca252d8f7bca1c9696c5b1e07dc794d45a5e5bc589e0a8f8118794:1'),
(4,'2026-10-21',null,null,2,'transfer','Transfer to Wallet','To TAN POH TIN','out',9.0000,0.0000,null,'tng-source:873839d4b631776d6b5469efd34d3e8a9ae4f7309df042c2a5c109d19827c211:1'),
(5,'2026-10-21',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0020,24.2400,null,'tng-source:3aff7a69e61c8ad5f6a087760698ddb6900cb30fe2647a7a8177418466f61bc7:1'),
(4,'2026-10-22',null,null,1,'transfer','Receive from Wallet','From ONG CHUN ZHAO','in',15.7000,15.7000,null,'tng-source:33af32e2fa4a135bca2efff8125697bda86fcee374dc53b9027d27bce527610d:1'),
(4,'2026-10-22',null,null,2,'transfer','GO+ Cash Out','To TNG GO+','out',15.7000,0.0000,null,'tng-source:0dd2e768920fb7e9cb0ae179facfb24a68bf78c2ed1f18f82170c0726f231de3:1'),
(5,'2026-10-22',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0013,15.2500,null,'tng-source:d4e6cb865c59b9256cd7858389fcb9118ff06a97f1d234b2c2cf069b43bd4c89:1'),
(5,'2026-10-22',null,null,2,'transfer','GO+ Cash In','From TNG eWallet','in',15.7000,30.9500,null,'tng-source:356b81916070ff38a6506bd523443b2dd60c517a98a3cf11d7c2980f6e3155c1:1'),
(4,'2026-10-23',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',6.3000,6.3000,null,'tng-source:65cf4ecd931d3e54b28a861389106a8d3279521fc2fa0b93ed48839ab48c3cad:1'),
(4,'2026-10-23',null,null,2,'transfer','Transfer to Wallet','To Fund Transfer','out',6.3000,0.0000,null,'tng-source:412c77ec7d941411769ea13bce53ce606a86069f4877ef9c726490e3c6c97fd4:1'),
(4,'2026-10-23',null,null,3,'transfer','Receive from Wallet','From KHOR YING XIN','in',9.0000,9.0000,null,'tng-source:05ff325b2a2b3f364c48d8b0ea8b7dd782486749f95f09d7d5cbed0804a4b1bd:1'),
(5,'2026-10-23',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0026,30.9500,null,'tng-source:220224a3c028d197e8307ef08a09e9b00d593f6ac9b8473b4bc9c4fcd6ddc0af:1'),
(4,'2026-10-24',null,'2026-10-24T00:30:00.000Z',1,'transport','TNGOW3MY1','Payment to PLUS - JAWI 24/10/2026 08:30 AM RM2.30 RM6.70','out',2.3000,6.7000,null,'tng-source:a09d69c9fc8974c82f455b93145728f2405a9d1eb49691d87ac007b224e430ab:1'),
(4,'2026-10-24',null,null,2,'transfer','DUITNOW_RECEIVEFROM','From VEFROM OOI CHIN PING','in',50.0000,56.7000,null,'tng-source:103abaf40c5bc15982b6f09627c3ea1589de065ad3064c2edea69088803ac9b8:1'),
(4,'2026-10-24',null,null,3,'transfer','GO+ Cash Out','To TNG GO+','out',56.7000,0.0000,null,'tng-source:88abc9624bcf0b8914febc7b25d7d674bccef05002eadaef328a23c96cbee052:1'),
(4,'2026-10-24',null,null,4,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',40.4300,40.4300,null,'tng-source:4310ba2dd97561aac60bc1284a8a5aad4221a1144f7005f59af8174b5094d07d:1'),
(4,'2026-10-24',null,null,5,'purchase','TNGOW3MY1','Payment to GWP','out',40.4300,0.0000,null,'tng-source:d2546d8a2652bdfd3bfa1e831c62c74fbde7e06a52eac1d29af6c2c1d29d0716:1'),
(4,'2026-10-24',null,null,6,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',4.5000,4.5000,null,'tng-source:e2e4eecf232870fe3fea73f72804756d7e23453a2be81854d6762c7a0d4f2b95:1'),
(4,'2026-10-24',null,null,7,'transfer','Transfer to Wallet','To Fund Transfer','out',4.5000,0.0000,null,'tng-source:4dfe232b1802919f03197eef8fe346234b2f8ed37468dfb16b34ee28a0c5c75d:1'),
(5,'2026-10-24',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0021,24.6500,null,'tng-source:32ab7692de9c3a52a01fd9a50c83279861aef0b3d05a8e027e37e379d0645e3f:1'),
(5,'2026-10-24',null,null,2,'transfer','GO+ Cash In','From TNG eWallet','in',56.7000,81.3500,null,'tng-source:5f0901e48eff0b7d014b870b8ee6ce96c847f1613b6548fca7c0faece422aad1:1'),
(4,'2026-10-25',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',2.3000,2.3000,null,'tng-source:e04f0ca083a5440d3d4f2bf2fec1ad8e981a042b7bdfa8bbe2c7c52faa47fbc5:1'),
(4,'2026-10-25',null,'2026-10-25T06:35:00.000Z',2,'transport','TNGOW3MY1','Payment to PLUS - JURU 25/10/2026 02:35 PM RM2.30 RM0.00','out',2.3000,0.0000,null,'tng-source:be4a3e7ad6c77fbecb8e8c57b35bdccf87005a93d26d69d0fbaf35ef4458e604:1'),
(5,'2026-10-25',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0034,36.4200,null,'tng-source:de35697fd1fc8349a17c65e2e81b8ffbd4a0346453a9b3cbc03cc7e5f13f7ae1:1'),
(4,'2026-10-26',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',9.9900,9.9900,null,'tng-source:7d9413785cbf93f23f87c42bd1ebe1979c358e373654b55b91a8cfec83a09857:1'),
(4,'2026-10-26',null,null,2,'purchase','TNGOW3MY1','Payment to QSR STORES SDN BHD','out',9.9900,0.0000,null,'tng-source:764d8c2649f6a2d92681a38f04d531d4d3374dbf4e152d234abc5cc99e9bda3b:1'),
(5,'2026-10-26',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0029,34.1300,null,'tng-source:35610094c866353b573513f0df43f2d25fa15be85104814463226baea68615fd:1'),
(5,'2026-10-27',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0029,24.1400,null,'tng-source:2fc843d7638c18a430da1708878082829c615666cafb2e9a28ba90c2fb0b7801:1'),
(5,'2026-10-28',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0020,24.1400,null,'tng-source:2fb96efa4650bab0e6196fb2245216699aa10437b451eb734b5a64d3cf56e8bc:1'),
(5,'2026-10-29',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0020,24.1400,null,'tng-source:97ed53814a7ed266dbd0052700f7a72c74f34fe9300c854ca663fff9973ee45d:1'),
(4,'2026-10-30',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',9.0000,9.0000,null,'tng-source:8701c88b592b8221ddec97c5a7ce6caa6c87487431627a50e78c4841a7fee2f6:1'),
(4,'2026-10-30',null,null,2,'transfer','Transfer to Wallet','To TAN POH TIN','out',9.0000,0.0000,null,'tng-source:2e46e8d6d79fa37721945f78556cf3102a94938b4d720683cb99bce54bfb1cd3:1'),
(4,'2026-10-30',null,null,3,'transfer','Receive from Wallet','From KHOR YING XIN','in',7.2000,7.2000,null,'tng-source:5496fafb24513f97ee1469d3a593c2f69f2e03e12c9bec40a0636b029823b6ba:1'),
(5,'2026-10-30',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0020,24.1500,null,'tng-source:12dc11af364d6bacfc9c0b5fab672520610776d19a4d95dbc578a457af025a6a:1'),
(5,'2026-10-31',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0013,15.1500,null,'tng-source:8768f95af3d68285c3da7c9eecb8f756cbb0f636cb3255c7a19bdc1866bfbe3a:1'),
(4,'2026-11-16',null,null,1,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',6.1200,6.1200,null,'tng-source:e14da2f8d2c574e5afc14f65953316d5fc8cb8bec04ba6d1a4ec49cb66873455:1'),
(4,'2026-11-16',null,null,2,'purchase','TNGOW3MY1','Payment to GWP','out',6.1200,0.0000,null,'tng-source:03f35e431414ca32cb2df1fff319af46bc8d553e11c43f2246ea9ab0ee1d3d37:1'),
(5,'2026-11-16',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0037,40.9000,null,'tng-source:1884c180e8607eed4c87f3c622193ccedb60b68dfb6f2160538a4e1bf51c525b:1'),
(5,'2026-11-17',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0035,34.7800,null,'tng-source:43c23260415c234ab802d3721892f6d7ddd9661b053fdb38917733106a16b769:1'),
(4,'2026-11-18',null,null,1,'transfer','TNG RELOAD PIN EPS55691560','TNG reload - source pending','in',20.0000,20.0000,null,'tng-source:0b6582f058faafdf50b4b1a30bd835b44c0687d0f20f9ea0da323101a87cd525:1'),
(5,'2026-11-18',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0029,34.7900,null,'tng-source:4252eaa766066d89fae0effbedf6d52e4b19cd3e7ae029d28a3a46405b6693db:1'),
(5,'2026-11-19',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0030,34.7900,null,'tng-source:ba2aad609193f02e0d96adee51f673ec57c6e73dd6ad5bd441fc09add66f6a55:1'),
(5,'2026-11-20',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0030,34.7900,null,'tng-source:9d10df663f5a7e0225dbb6751888cd7572006593d1d0178fe9e0ddd2156f737c:1'),
(4,'2026-11-21',null,'2026-11-21T00:29:00.000Z',1,'transport','TNGOW3MY1','Payment to PLUS - JAWI 21/11/2026 08:29 AM RM2.30 RM17.70','out',2.3000,17.7000,null,'tng-source:fb39ec7259872746b180878a38e1cc69e3c7de7e8a9c8108fe26454285bd50f8:1'),
(4,'2026-11-21',null,null,2,'purchase','TNGOW3MY1','Payment to MEE REBUS RASHID','out',12.0000,5.7000,null,'tng-source:f20ebb8c700f7e88a827234544c735826d19eeeb5259d3b77ea2f134704cfa91:1'),
(4,'2026-11-21',null,null,3,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',8.0000,13.7000,null,'tng-source:fc1d0b4839fbbac2fd365b49a91669314ad124db671e9c61dff51758ca9aa2aa:1'),
(4,'2026-11-21',null,null,4,'transfer','Transfer to Wallet','To Fund Transfer','out',8.0000,5.7000,null,'tng-source:19765241a94f904c7e52dcba82cd315d4dac2a8845f34d4754362e5109f21bec:1'),
(5,'2026-11-21',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0030,34.7900,null,'tng-source:dc2f8acc720c0522f259ec99bd91b77b4cd2533aa4b7804919cb5f1b1e29409a:1'),
(4,'2026-11-22',null,'2026-11-22T06:02:00.000Z',1,'transport','TNGOW3MY1','Payment to PLUS - JURU 22/11/2026 02:02 PM RM2.30 RM3.40','out',2.3000,3.4000,null,'tng-source:d49119dfbb3fc3cff4b5fb89b5f0142ba1a4cdd66b5c7b3727cb1e7c8935b6d3:1'),
(4,'2026-11-22',null,null,2,'transfer','TNGOW3MY1 Quick Reload Payment (via GO+ Balance)','From TNG GO+','in',5.7400,9.1400,null,'tng-source:b0541bf87500130e5508621dfec8e170aa4f9e66a319a06dbe11b0e89defd510:1'),
(4,'2026-11-22',null,'2026-11-22T07:02:00.000Z',3,'transport','TNGOW3MY1','Payment to JPP - JAMBATAN PULAU PINANG 22/11/2026 03:02 PM RM5.74 RM3.40','out',5.7400,3.4000,null,'tng-source:5f101fbcac4cb24e5ff9336bfdd01bc7c566bf0bd37739270e94c6de1a6ed627:1'),
(5,'2026-11-22',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0030,26.8000,null,'tng-source:c0025bbb87d86c6ad1431618fe6b9d419afa50b52e7e4d0a753fecfc4e2c115d:1'),
(5,'2026-11-23',null,null,1,'interest','GO+ Daily Earnings','GO+ daily interest','in',0.0018,21.0600,null,'tng-source:b83f824f92271db5712a94f4d467d405058be867e98d2be9af907d6a7a14cedb:1');
create temporary table tng_source_balances (
  sub_account_id bigint,month date,balance_date date,balance numeric(20,4),status text,
  old_balance numeric(20,4),old_date date,old_status text
) on commit drop;
insert into tng_source_balances values
(4,'2026-09-01','2026-09-30',0.0000,'provisional',null,null,null),
(4,'2026-10-01','2026-10-31',7.2000,'provisional',null,null,null),
(4,'2026-11-01','2026-11-30',3.4000,'provisional',0.0000,'2026-11-30','provisional'),
(5,'2026-09-01','2026-09-30',24.2600,'provisional',null,null,null),
(5,'2026-10-01','2026-10-31',15.1500,'provisional',null,null,null),
(5,'2026-11-01','2026-11-30',21.0600,'provisional',89.0900,'2026-11-30','provisional');
create temporary table tng_source_corrections(id bigint,sub_account_id bigint,date date,amount numeric(20,4),
  balance numeric(20,4),old_direction text,direction text,type text) on commit drop;
insert into tng_source_corrections values
(255,4,'2025-07-25',20.0000,20.0000,'in','out','transfer'),
(431,4,'2025-09-21',20.0000,20.0000,'in','out','transfer'),
(2165,5,'2025-11-21',11.0000,125.5800,'out','in','transfer');
lock table public.zyfn_transactions,public.zyfn_monthly_balances in share row exclusive mode;
do $$
begin
  if exists(select 1 from tng_source_corrections seed left join public.zyfn_transactions saved on saved.id=seed.id
    where saved.id is null or (saved.sub_account_id,saved.date,saved.amount,saved.balance,saved.type)
      is distinct from (seed.sub_account_id,seed.date,seed.amount,seed.balance,seed.type)
      or saved.direction not in (seed.old_direction,seed.direction))
  then raise exception 'Direction correction target changed; review before applying'; end if;
  if exists(select 1 from tng_source_txns seed join public.zyfn_transactions saved using(sub_account_id,import_key)
    where (saved.date,saved.direction,saved.amount,saved.balance,saved.type,saved.description,saved.detail,saved.sort_no)
    is distinct from (seed.date,seed.direction,seed.amount,seed.balance,seed.type,seed.description,seed.detail,seed.sort_no))
  then raise exception 'Existing source-update transaction differs; review before importing'; end if;
  if exists(select 1 from tng_source_txns seed join public.zyfn_transactions saved
    on saved.sub_account_id=seed.sub_account_id and saved.date=seed.date and saved.direction=seed.direction
    and saved.amount=seed.amount and saved.balance=seed.balance and saved.import_key is distinct from seed.import_key
    where not exists(select 1 from tng_source_txns same_batch where same_batch.import_key=saved.import_key))
  then raise exception 'A new source occurrence already exists through another import; review to avoid duplicates'; end if;
  if exists(select 1 from tng_source_balances seed join public.zyfn_monthly_balances saved using(sub_account_id,month)
    where (saved.balance,saved.balance_date,saved.status) is distinct from (seed.balance,seed.balance_date,seed.status)
      and (saved.balance,saved.balance_date,saved.status) is distinct from (seed.old_balance,seed.old_date,seed.old_status))
  then raise exception 'Monthly balance changed since the read-only audit; review before importing'; end if;
end;
$$;
update public.zyfn_transactions saved set direction=seed.direction
from tng_source_corrections seed where saved.id=seed.id and saved.direction=seed.old_direction;
insert into public.zyfn_transactions(sub_account_id,date,posted_date,time,sort_no,type,description,detail,direction,amount,balance,bank_ref,import_key) select sub_account_id,date,posted_date,time,sort_no,type,description,detail,direction,amount,balance,bank_ref,import_key from tng_source_txns
on conflict(sub_account_id,import_key) do nothing;
update public.zyfn_monthly_balances saved
set balance=seed.balance,balance_date=seed.balance_date,status=seed.status
from tng_source_balances seed where saved.sub_account_id=seed.sub_account_id and saved.month=seed.month
and (saved.balance,saved.balance_date,saved.status) is distinct from (seed.balance,seed.balance_date,seed.status);
insert into public.zyfn_monthly_balances(sub_account_id,month,balance_date,balance,status)
select sub_account_id,month,balance_date,balance,status from tng_source_balances
on conflict(sub_account_id,month) do nothing;
select sub_account_id,count(*) as supplied_additions from tng_source_txns group by sub_account_id;
commit;
