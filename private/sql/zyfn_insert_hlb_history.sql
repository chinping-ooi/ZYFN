-- HLB: data only; 182 transactions, 3 monthly balances.
-- Requires sql/zyfn_create_tables_and_seed.sql. Known old Visa last4 values are corrected below.
-- No transfer records, matching, FD links or FD register inserts. No FD seed prerequisite.
-- Scope: Nov 2025 through partial Nov 2026, supplied records only.
-- Source balances are preserved, including provisional Excel formula balances.
-- balance_date is calendar month-end; provisional status does not certify month completeness.
-- For existing old balance dates, run sql/zyfn_standardize_monthly_balance_dates.sql first.
-- PBE includes 6-11 continuation detail on uniquely matched rows; May aggregates remain pending breakdown.
-- TNG uses the latest user-confirmed original text, including Sep/Oct 2026. Inferred counterparts are excluded.

-- Identical import keys are skipped; differing saved data aborts without overwriting.
-- Do not also run the combined history SQL: PBE descriptions have been enriched here.
begin;
select set_config('zyfn.actor','hlb-history-import',true);
select set_config('zyfn.reason','Supplied historical data only; transfer matching deferred',true);
create temporary table account_history_txns (
  sub_account_id bigint,date date,posted_date date,time timestamptz,sort_no bigint,
  type text,description text,detail text,direction text,amount numeric(20,4),
  balance numeric(20,4),bank_ref text,import_key text primary key
) on commit drop;
insert into account_history_txns (sub_account_id,date,posted_date,time,sort_no,type,description,detail,direction,amount,balance,bank_ref,import_key) values
(2,'2026-09-01',null,null,1,'purchase','QR PaymentSUMMER DESSERT20260901HLBBMYKLA30OQR99752916','Payment to SUMMER DESSERT','out',6.4000,3966.4100,null,'history:2:2026-09-01:1'),
(2,'2026-09-02',null,null,1,'purchase','QR PaymentSAELEENAJU20260901HLBBMYKL040OQR06584803','Payment to SAELEENAJU','out',6.0000,3960.4100,null,'history:2:2026-09-02:1'),
(2,'2026-09-02',null,null,2,'rental','RENTAL SEP 2026CHEAM EAK KEAT20260902HLBBMYKL010ORM90417323','Rental Sep 2026','out',413.6000,3546.8100,null,'history:2:2026-09-02:2'),
(2,'2026-09-02',null,null,3,'purchase','QR PaymentYAO91ENTERPRISE20260902HLBBMYKL030OQR08980259','Payment to YAO91ENTERPRISE','out',5.5000,3541.3100,null,'history:2:2026-09-02:3'),
(2,'2026-09-02',null,null,4,'fd_placement','11111111129629911957MAYBANK BERHAD2609021710300401','FD placement - MBB','out',2500.0000,1041.3100,null,'history:2:2026-09-02:4'),
(2,'2026-09-03',null,null,1,'transfer','Fund transferOOI CHIN PING20260902HLBBMYKL010ORM89733646','To account (pending match)','out',50.0000,991.3100,null,'history:2:2026-09-03:1'),
(2,'2026-09-03',null,null,2,'purchase','QR PaymentLEONWEIJUN20260903HLBBMYKL030OQR10230525','Payment to LEONWEIJUN','out',10.9000,980.4100,null,'history:2:2026-09-03:2'),
(2,'2026-09-04',null,null,1,'purchase','QR PaymentTANJITPAY20260903HLBBMYKL040OQR09440934','Payment to TANJITPAY','out',7.7000,972.7100,null,'history:2:2026-09-04:1'),
(2,'2026-09-04',null,null,2,'purchase','QR PaymentLAICHOWHAR20260904HLBBMYKL040OQR11619937','Payment to LAICHOWHAR','out',10.0000,962.7100,null,'history:2:2026-09-04:2'),
(2,'2026-09-05',null,null,1,'purchase','QR PaymentMOHD SHARIZAL BIN CHE AMA20260904HLBBMYKL040OQR11152991','Payment to MOHD SHARIZAL BIN CHE AMA','out',5.5000,957.2100,null,'history:2:2026-09-05:1'),
(2,'2026-09-05',null,null,2,'purchase','QR PaymentBLISSFUL BITES BAKERY20260905HLBBMYKL030OQR13314547','Payment to BLISSFUL BITES BAKERY','out',3.4000,953.8100,null,'history:2:2026-09-05:2'),
(2,'2026-09-05',null,null,3,'purchase','QR PaymentHOCHIAYEONG20260905HLBBMYKL030OQR12508473','Payment to HOCHIAYEONG','out',1.5000,952.3100,null,'history:2:2026-09-05:3'),
(2,'2026-09-06',null,null,1,'purchase','QR PaymentHOCHIAYEONG20260905HLBBMYKL030OQR12500467','Payment to HOCHIAYEONG','out',6.5000,945.8100,null,'history:2:2026-09-06:1'),
(2,'2026-09-06',null,null,2,'purchase','QR PaymentONGBEEPHONG20260906HLBBMYKL030OQR14462689','Payment to ONGBEEPHONG','out',3.0000,942.8100,null,'history:2:2026-09-06:2'),
(2,'2026-09-07',null,null,1,'purchase','LBH0000Order90035521265GHL EPAYMENTS SDN BHD2609061203220288','Payment to LBH0000Order','out',9.5600,933.2500,null,'history:2:2026-09-07:1'),
(2,'2026-09-08',null,null,1,'purchase','QR PaymentTANYIWEI20260907HLBBMYKL040OQR15140004','Payment to TANYIWEI','out',5.8000,927.4500,null,'history:2:2026-09-08:1'),
(2,'2026-09-08',null,null,2,'purchase','QR PaymentNASILEMAKAUNTYDANAM20260908HLBBMYKL030OQR17363121','Payment to NASILEMAKAUNTYDANAM','out',6.0000,921.4500,null,'history:2:2026-09-08:2'),
(2,'2026-09-09',null,null,1,'purchase','QR PaymentLIMHOWKHIAM20260908HLBBMYKL030OQR16554082','Payment to LIMHOWKHIAM','out',6.5000,914.9500,null,'history:2:2026-09-09:1'),
(2,'2026-09-09',null,null,2,'purchase','QR PaymentALIBABAGARDENSEAFOOD(CHON20260909HLBBMYKL030OQR18725647','Payment to ALIBABAGARDENSEAFOOD(CHON','out',2.0000,912.9500,null,'history:2:2026-09-09:2'),
(2,'2026-09-09',null,null,3,'purchase','QR PaymentNUN DESSERT ENTERPRISE20260909HLBBMYKL030OQR18320429','Payment to NUN DESSERT ENTERPRISE','out',6.0000,906.9500,null,'history:2:2026-09-09:3'),
(2,'2026-09-10',null,null,1,'purchase','QR PaymentLIMHOWKHIAM20260909HLBBMYKL030OQR18020010','Payment to LIMHOWKHIAM','out',7.0000,899.9500,null,'history:2:2026-09-10:1'),
(2,'2026-09-10',null,null,2,'purchase','QR PaymentLEONWEIJUN20260910HLBBMYKL030OQR19729394','Payment to LEONWEIJUN','out',10.9000,889.0500,null,'history:2:2026-09-10:2'),
(2,'2026-09-11',null,null,1,'purchase','QR PaymentSIN HONG RESTAURANT20260910HLBBMYKL030OQR19400121','Payment to SIN HONG RESTAURANT','out',4.6000,884.4500,null,'history:2:2026-09-11:1'),
(2,'2026-09-11',null,null,2,'purchase','QR PaymentLAICHOWHAR20260911HLBBMYKL040OQR21602415','Payment to LAICHOWHAR','out',10.0000,874.4500,null,'history:2:2026-09-11:2'),
(2,'2026-09-14',null,null,1,'purchase','QR PaymentSIN HONG RESTAURANT20260911HLBBMYKL030OQR20819017','Payment to SIN HONG RESTAURANT','out',4.6000,869.8500,null,'history:2:2026-09-14:1'),
(2,'2026-09-14',null,null,2,'purchase','4027655147QSR STORES SDN BHD 032609141231020442','Payment to merchant (pending name)','out',38.9900,830.8600,null,'history:2:2026-09-14:2'),
(2,'2026-09-14',null,null,3,'purchase','QR PaymentSIN HONG RESTAURANT20260914HLBBMYKL030OQR24843046','Payment to SIN HONG RESTAURANT','out',0.1000,830.7600,null,'history:2:2026-09-14:3'),
(2,'2026-09-15',null,null,1,'purchase','QR PaymentSIN HONG RESTAURANT20260914HLBBMYKL030OQR24836049','Payment to SIN HONG RESTAURANT','out',4.6000,826.1600,null,'history:2:2026-09-15:1'),
(2,'2026-09-15',null,null,2,'purchase','QR PaymentONGBEEPHONG20260915HLBBMYKL030OQR26847495','Payment to ONGBEEPHONG','out',3.0000,823.1600,null,'history:2:2026-09-15:2'),
(2,'2026-09-15',null,null,3,'purchase','QR PaymentmohdsharizalbinCheama20260915HLBBMYKL040OQR26469023','Payment to mohdsharizalbinCheama','out',5.0000,818.1600,null,'history:2:2026-09-15:3'),
(2,'2026-09-16',null,null,1,'purchase','QR PaymentTANYIWEI20260915HLBBMYKL040OQR26130205','Payment to TANYIWEI','out',2.9000,815.2600,null,'history:2:2026-09-16:1'),
(2,'2026-09-16',null,null,2,'purchase','QR PaymentKEEHANTEONG20260916HLBBMYKL030OQR28226364','Payment to KEEHANTEONG','out',9.0000,806.2600,null,'history:2:2026-09-16:2'),
(2,'2026-09-16',null,null,3,'purchase','QR PaymentSUMMER DESSERT20260916HLBBMYKLA30OQR69090173','Payment to SUMMER DESSERT','out',6.5000,799.7600,null,'history:2:2026-09-16:3'),
(2,'2026-09-16',null,null,4,'purchase','QR PaymentNGSHISHYUAN20260916HLBBMYKL030OQR27750768','Payment to NGSHISHYUAN','out',14.0000,785.7600,null,'history:2:2026-09-16:4'),
(2,'2026-09-17',null,null,1,'purchase','QR PaymentLUM YEW CHEONG20260916HLBBMYKL040OQR27748603','Payment to LUM YEW CHEONG','out',6.0000,779.7600,null,'history:2:2026-09-17:1'),
(2,'2026-09-18',null,null,1,'purchase','QR PaymentFOOMEELAN20260917HLBBMYKL040OQR29020971','Payment to FOOMEELAN','out',6.0000,773.7600,null,'history:2:2026-09-18:1'),
(2,'2026-09-18',null,null,2,'ptptn','Z20260001137402e-Mandate EnrolmentPTPTN APPS DD PRIME(E-MANDATE)2609182114260323','PTPTN payment','out',1.0000,772.7600,null,'history:2:2026-09-18:2'),
(2,'2026-09-18',null,null,3,'ptptn','Y20260002712737PTPTN APPS ELMASI2609182051090040','PTPTN payment','out',121.7000,651.0600,null,'history:2:2026-09-18:3'),
(2,'2026-09-18',null,null,4,'purchase','QR PaymentNGSHISHYUAN20260918HLBBMYKL030OQR30415126','Payment to NGSHISHYUAN','out',7.0000,644.0600,null,'history:2:2026-09-18:4'),
(2,'2026-09-19',null,null,1,'purchase','QR PaymentSIN HONG RESTAURANT20260918HLBBMYKL030OQR30061995','Payment to SIN HONG RESTAURANT','out',4.6000,639.4600,null,'history:2:2026-09-19:1'),
(2,'2026-09-20',null,null,1,'purchase','QR PaymentLIMHAURJYE20260919HLBBMYKL040OQR32157849','Payment to LIMHAURJYE','out',170.0000,469.4600,null,'history:2:2026-09-20:1'),
(2,'2026-09-21',null,null,1,'transfer','Fund transferOOI CHIN PING20260920HLBBMYKL010ORM07034667','To account (pending match)','out',50.0000,419.4600,null,'history:2:2026-09-21:1'),
(2,'2026-09-21',null,null,2,'purchase','QR PaymentONGBEEPHONG20260921HLBBMYKL030OQR34745198','Payment to ONGBEEPHONG','out',4.2000,415.2600,null,'history:2:2026-09-21:2'),
(2,'2026-09-22',null,null,1,'ptptn','Fund transferPTPTNOOI CHIN PING20260921HLBBMYKL010ORM07652919','PTPTN payment','out',121.7000,293.5600,null,'history:2:2026-09-22:1'),
(2,'2026-09-22',null,null,2,'transfer','Fund transferOOI CHIN PING20260922HLBBMYKL010ORM08999704','To account (pending match)','out',50.0000,243.5600,null,'history:2:2026-09-22:2'),
(2,'2026-09-22',null,null,3,'purchase','QR PaymentPELITA CHAI LENG PARK20260922HLBBMYKL030OQR35672492','Payment to PELITA CHAI LENG PARK','out',6.6500,236.9100,null,'history:2:2026-09-22:3'),
(2,'2026-09-22',null,null,4,'ptptn','Y20260002726720e-Mandate EnrolmentPTPTN APPS DD ELMASI(E-MANDATE2609221139320441','PTPTN payment','out',1.0000,235.9100,null,'history:2:2026-09-22:4'),
(2,'2026-09-23',null,null,1,'purchase','QR PaymentLIMHOWKHIAM20260922HLBBMYKL030OQR35314924','Payment to LIMHOWKHIAM','out',6.5000,229.4100,null,'history:2:2026-09-23:1'),
(2,'2026-09-23',null,null,2,'purchase','QR PaymentKEEHANTEONG20260923HLBBMYKL030OQR37251998','Payment to KEEHANTEONG','out',9.0000,220.4100,null,'history:2:2026-09-23:2'),
(2,'2026-09-23',null,null,3,'purchase','QR PaymentCENCAMLI20260923HLBBMYKL040OQR36882958','Payment to CENCAMLI','out',6.5000,213.9100,null,'history:2:2026-09-23:3'),
(2,'2026-09-24',null,null,1,'purchase','QR PaymentSIN HONG RESTAURANT20260923HLBBMYKL030OQR36613084','Payment to SIN HONG RESTAURANT','out',4.6000,209.3100,null,'history:2:2026-09-24:1'),
(2,'2026-09-24',null,null,2,'purchase','QR PaymentNGSHISHYUAN20260924HLBBMYKL030OQR38324109','Payment to NGSHISHYUAN','out',7.0000,202.3100,null,'history:2:2026-09-24:2'),
(2,'2026-09-25',null,null,1,'purchase','QR PaymentONGCHENGHUA20260924HLBBMYKL040OQR37944077','Payment to ONGCHENGHUA','out',7.0000,195.3100,null,'history:2:2026-09-25:1'),
(2,'2026-09-25',null,null,2,'purchase','QR PaymentLAICHOWHAR20260925HLBBMYKL040OQR40118804','Payment to LAICHOWHAR','out',30.0000,165.3100,null,'history:2:2026-09-25:2'),
(2,'2026-09-26',null,null,1,'purchase','QR PaymentSIN HONG RESTAURANT20260925HLBBMYKL030OQR39359019','Payment to SIN HONG RESTAURANT','out',4.6000,160.7100,null,'history:2:2026-09-26:1'),
(2,'2026-09-26',null,null,2,'purchase','QR PaymentLIMHAURJYE20260926HLBBMYKL040OQR41022500','Payment to LIMHAURJYE','out',200.0000,-39.2900,null,'history:2:2026-09-26:2'),
(2,'2026-09-28',null,null,1,'ptptn','PTPTNOOI CHIN PING20260926PBBEMYKL010ORM12191758','PTPTN payment','in',121.7000,82.4100,null,'history:2:2026-09-28:1'),
(2,'2026-09-29',null,null,1,'purchase','QR PaymentLUM YEW CHEONG20260928HLBBMYKL040OQR44234484','Payment to LUM YEW CHEONG','out',15.0000,67.4100,null,'history:2:2026-09-29:1'),
(2,'2026-09-29',null,null,2,'purchase','4064398090PIZZA HUT RESTAURANTS SDN BHD2609291054330491','Payment to merchant (pending name)','out',27.6500,39.7600,null,'history:2:2026-09-29:2'),
(2,'2026-09-30',null,null,1,'purchase','QR PaymentLIMHOWKHIAM20260929HLBBMYKL030OQR44827152','Payment to LIMHOWKHIAM','out',7.0000,32.7600,null,'history:2:2026-09-30:1'),
(2,'2026-09-30',null,null,2,'purchase','QR PaymentNGSHISHYUAN20260930HLBBMYKL030OQR46558821','Payment to NGSHISHYUAN','out',7.0000,25.7600,null,'history:2:2026-09-30:2'),
(2,'2026-09-30',null,null,3,'salary','sept 2026 SalaryOptional DetailsMAX SYSTEM SOLUTION SDN BHDECMS 30010516552026093006929012000055676','Salary','in',3651.4400,3677.2000,null,'history:2:2026-09-30:3'),
(2,'2026-09-30',null,null,4,'purchase','QR PaymentLIMHOWKHIAM20260930HLBBMYKL030OQR46223156','Payment to LIMHOWKHIAM','out',6.5000,3670.7000,null,'history:2:2026-09-30:4'),
(2,'2026-10-01',null,null,1,'purchase','QR Payment99 SPEEDMART20261001HLBBMYKL030OQR48647012','Payment to 99 SPEEDMART','out',5.6000,3665.1000,null,'history:2:2026-10-01:1'),
(2,'2026-10-01',null,null,2,'purchase','QR PaymentLEONWEIJUN20261001HLBBMYKL030OQR48522895','Payment to LEONWEIJUN','out',10.9000,3654.2000,null,'history:2:2026-10-01:2'),
(2,'2026-10-01',null,null,3,'purchase','QR PaymentFOOMEELAN20261001HLBBMYKL040OQR48090401','Payment to FOOMEELAN','out',6.0000,3648.2000,null,'history:2:2026-10-01:3'),
(2,'2026-10-01',null,null,4,'purchase','QR PaymentSIN HONG RESTAURANT20261001HLBBMYKL030OQR47692236','Payment to SIN HONG RESTAURANT','out',2.3000,3645.9000,null,'history:2:2026-10-01:4'),
(2,'2026-10-02',null,null,1,'transfer','Fund transferOOI CHIN PING20261002HLBBMYKL010ORM19408411','To account (pending match)','out',50.0000,3595.9000,null,'history:2:2026-10-02:1'),
(2,'2026-10-02',null,null,2,'purchase','QR PaymentCHEWCHINNGI20261002HLBBMYKL040OQR00094202','Payment to CHEWCHINNGI','out',9.0000,3586.9000,null,'history:2:2026-10-02:2'),
(2,'2026-10-02',null,null,3,'purchase','QR PaymentISLAMMDSHAIFUL20261002HLBBMYKL040OQR00088852','Payment to ISLAMMDSHAIFUL','out',3.5000,3583.4000,null,'history:2:2026-10-02:3'),
(2,'2026-10-02',null,null,4,'ptptn','Y20260002726720PTPTN APPS DD ELMASII2610029262959','PTPTN payment','out',121.7000,3461.7000,null,'history:2:2026-10-02:4'),
(2,'2026-10-02',null,null,5,'purchase','QR PaymentONGCHENGHUA20261002HLBBMYKL040OQR49288132','Payment to ONGCHENGHUA','out',7.0000,3454.7000,null,'history:2:2026-10-02:5'),
(2,'2026-10-03',null,null,1,'rental','Fund transferRENTAL OCTOBER 2026CHEAM EAK KEAT20261003HLBBMYKL010ORM20456603','Rental Oct 2026','out',437.5000,3017.2000,null,'history:2:2026-10-03:1'),
(2,'2026-10-04',null,null,1,'purchase','QR PaymentKEEHANTEONG20261004HLBBMYKL030OQR03124029','Payment to KEEHANTEONG','out',9.0000,3008.2000,null,'history:2:2026-10-04:1'),
(2,'2026-10-04',null,null,2,'purchase','QR PaymentMACALLUMOCEANENTERPRISE20261004HLBBMYKL030OQR02635742','Payment to MACALLUMOCEANENTERPRISE','out',47.5000,2960.7000,null,'history:2:2026-10-04:2'),
(2,'2026-10-04',null,null,3,'transfer','Fund transferFDOOI CHIN PING20261004HLBBMYKL010ORM20744817','To MBB','out',2000.0000,960.7000,null,'history:2:2026-10-04:3'),
(2,'2026-10-05',null,null,1,'purchase','QR PaymentLEONWEIJUN20261005HLBBMYKL030OQR04439975','Payment to LEONWEIJUN','out',9.9000,950.8000,null,'history:2:2026-10-05:1'),
(2,'2026-10-05',null,null,2,'purchase','QR PaymentSIN HONG RESTAURANT20261005HLBBMYKL030OQR03690158','Payment to SIN HONG RESTAURANT','out',3.7000,947.1000,null,'history:2:2026-10-05:2'),
(2,'2026-10-06',null,null,1,'purchase','QR PaymentALIBABAGARDENSEAFOOD(CHON20261006HLBBMYKL030OQR05964391','Payment to ALIBABAGARDENSEAFOOD(CHON','out',2.4000,944.7000,null,'history:2:2026-10-06:1'),
(2,'2026-10-06',null,null,2,'purchase','QR PaymentTHIHAOO20261006HLBBMYKL040OQR05926727','Payment to THIHAOO','out',7.0000,937.7000,null,'history:2:2026-10-06:2'),
(2,'2026-10-06',null,null,3,'purchase','QR PaymentSALAEMAEHANISAH20261006HLBBMYKL040OQR05533011','Payment to SALAEMAEHANISAH','out',6.0000,931.7000,null,'history:2:2026-10-06:3'),
(2,'2026-10-07',null,null,1,'purchase','QR PaymentNGSHISHYUAN20261007HLBBMYKL030OQR06962949','Payment to NGSHISHYUAN','out',7.0000,924.7000,null,'history:2:2026-10-07:1'),
(2,'2026-10-08',null,null,1,'purchase','4091024998QSR STORES SDN BHD 032610081723060140','Payment to merchant (pending name)','out',7.9900,916.7100,null,'history:2:2026-10-08:1'),
(2,'2026-10-08',null,null,2,'purchase','QR PaymentNUN DESSERT ENTERPRISE20261008HLBBMYKL030OQR08526749','Payment to NUN DESSERT ENTERPRISE','out',6.5000,910.2100,null,'history:2:2026-10-08:2'),
(2,'2026-10-08',null,null,3,'purchase','QR PaymentSIN HONG RESTAURANT20261008HLBBMYKL030OQR08180029','Payment to SIN HONG RESTAURANT','out',2.3000,907.9100,null,'history:2:2026-10-08:3'),
(2,'2026-10-09',null,null,1,'purchase','QR PaymentLIMHOWKHIAM20261009HLBBMYKL030OQR10061775','Payment to LIMHOWKHIAM','out',6.5000,901.4100,null,'history:2:2026-10-09:1'),
(2,'2026-10-09',null,null,2,'purchase','QR PaymentONGCHENGHUA20261009HLBBMYKL040OQR09717157','Payment to ONGCHENGHUA','out',7.0000,894.4100,null,'history:2:2026-10-09:2'),
(2,'2026-10-10',null,null,1,'purchase','QR PaymentTANTECKBOO20261010HLBBMYKL030OQR12202969','Payment to TANTECKBOO','out',160.2000,734.2100,null,'history:2:2026-10-10:1'),
(2,'2026-10-11',null,null,1,'transfer','Fund transferOOI CHIN PING20261011HLBBMYKL010ORM28542299','To account (pending match)','out',50.0000,684.2100,null,'history:2:2026-10-11:1'),
(2,'2026-10-11',null,null,2,'purchase','QR PaymentMACALLUMOCEANENTERPRISE20261011HLBBMYKL030OQR12945574','Payment to MACALLUMOCEANENTERPRISE','out',29.0000,655.2100,null,'history:2:2026-10-11:2'),
(2,'2026-10-12',null,null,1,'purchase','QR Payment99 SPEEDMART20261012HLBBMYKL030OQR14811114','Payment to 99 SPEEDMART','out',5.3500,649.8600,null,'history:2:2026-10-12:1'),
(2,'2026-10-12',null,null,2,'purchase','QR PaymentKHORCHINGLEE20261012HLBBMYKL040OQR14420074','Payment to KHORCHINGLEE','out',12.6000,637.2600,null,'history:2:2026-10-12:2'),
(2,'2026-10-12',null,null,3,'purchase','QR PaymentLIMHOWKHIAM20261012HLBBMYKL030OQR14006964','Payment to LIMHOWKHIAM','out',6.5000,630.7600,null,'history:2:2026-10-12:3'),
(2,'2026-10-13',null,null,1,'purchase','4103166392PIZZA HUT RESTAURANTS SDN BHD2610131031480456','Payment to merchant (pending name)','out',41.0500,589.7100,null,'history:2:2026-10-13:1'),
(2,'2026-10-13',null,null,2,'purchase','QR PaymentSIN HONG RESTAURANT20261013HLBBMYKL030OQR15342074','Payment to SIN HONG RESTAURANT','out',6.0000,583.7100,null,'history:2:2026-10-13:2'),
(2,'2026-10-15',null,null,1,'purchase','QR PaymentTHIHAOO20261015HLBBMYKL040OQR18771574','Payment to THIHAOO','out',7.0000,576.7100,null,'history:2:2026-10-15:1'),
(2,'2026-10-15',null,null,2,'purchase','QR PaymentCHINWOEIJIAN20261015HLBBMYKL040OQR18353571','Payment to CHINWOEIJIAN','out',2.5000,574.2100,null,'history:2:2026-10-15:2'),
(2,'2026-10-16',null,null,1,'transfer','Fund transferOOI CHIN PING20261016HLBBMYKL010ORM32752039','To account (pending match)','out',50.0000,524.2100,null,'history:2:2026-10-16:1'),
(2,'2026-10-17',null,null,1,'purchase','QR PaymentJimatRayaTP00120261017HLBBMYKL030OQR21655279','Payment to JimatRayaTP','out',2.3000,521.9100,null,'history:2:2026-10-17:1'),
(2,'2026-10-17',null,null,2,'purchase','QR PaymentLIMHAURJYE20261017HLBBMYKL040OQR21172112','Payment to LIMHAURJYE','out',60.0000,461.9100,null,'history:2:2026-10-17:2'),
(2,'2026-10-18',null,null,1,'purchase','QR PaymentDASEO - QUEENSBAY MALL20261018HLBBMYKL030OQR22658616','Payment to DASEO - QUEENSBAY MALL','out',42.5500,419.3600,null,'history:2:2026-10-18:1'),
(2,'2026-10-19',null,null,1,'purchase','QR Payment99 SPEEDMART20261019HLBBMYKL030OQR24437121','Payment to 99 SPEEDMART','out',1.0000,418.3600,null,'history:2:2026-10-19:1'),
(2,'2026-10-19',null,null,2,'purchase','4118554213QSR STORES SDN BHD 032610191725270150','Payment to merchant (pending name)','out',9.9900,408.3700,null,'history:2:2026-10-19:2'),
(2,'2026-10-19',null,null,3,'purchase','QR PaymentCHINWOEIJIAN20261019HLBBMYKL040OQR23890022','Payment to CHINWOEIJIAN','out',3.0000,405.3700,null,'history:2:2026-10-19:3'),
(2,'2026-10-19',null,null,4,'purchase','QR PaymentSIN HONG RESTAURANT20261019HLBBMYKL030OQR23573029','Payment to SIN HONG RESTAURANT','out',5.3000,400.0700,null,'history:2:2026-10-19:4'),
(2,'2026-10-20',null,null,1,'purchase','QR PaymentLEEKHENGSENG20261020HLBBMYKL030OQR25619263','Payment to LEEKHENGSENG','out',10.0000,390.0700,null,'history:2:2026-10-20:1'),
(2,'2026-10-20',null,null,2,'purchase','QR PaymentNGSHISHYUAN20261020HLBBMYKL030OQR25187336','Payment to NGSHISHYUAN','out',7.0000,383.0700,null,'history:2:2026-10-20:2'),
(2,'2026-10-20',null,null,3,'purchase','QR PaymentTANJITPAY20261020HLBBMYKL040OQR24824949','Payment to TANJITPAY','out',3.7000,379.3700,null,'history:2:2026-10-20:3'),
(2,'2026-10-21',null,null,1,'purchase','QR Payment99 SPEEDMART20261021HLBBMYKL030OQR26972807','Payment to 99 SPEEDMART','out',2.8500,376.5200,null,'history:2:2026-10-21:1'),
(2,'2026-10-21',null,null,2,'purchase','QR Payment99 SPEEDMART20261021HLBBMYKL030OQR26952911','Payment to 99 SPEEDMART','out',1.6000,374.9200,null,'history:2:2026-10-21:2'),
(2,'2026-10-21',null,null,3,'purchase','QR PaymentIKATTEPIINDERAWASIH20261021HLBBMYKL030OQR26949819','Payment to IKATTEPIINDERAWASIH','out',11.6000,363.3200,null,'history:2:2026-10-21:3'),
(2,'2026-10-21',null,null,4,'purchase','QR PaymentSIN HONG RESTAURANT20261021HLBBMYKL030OQR26244102','Payment to SIN HONG RESTAURANT','out',4.6000,358.7200,null,'history:2:2026-10-21:4'),
(2,'2026-10-22',null,null,1,'purchase','4125059194MCD 0245 BANDAR PERDA DT2610221046560164','Payment to merchant (pending name)','out',31.4000,327.3200,null,'history:2:2026-10-22:1'),
(2,'2026-10-22',null,null,2,'purchase','QR PaymentTANJITPAY20261022HLBBMYKL040OQR27602173','Payment to TANJITPAY','out',4.0000,323.3200,null,'history:2:2026-10-22:2'),
(2,'2026-10-23',null,null,1,'purchase','QR PaymentKEEHANTEONG20261023HLBBMYKL030OQR29835683','Payment to KEEHANTEONG','out',9.0000,314.3200,null,'history:2:2026-10-23:1'),
(2,'2026-10-23',null,null,2,'purchase','QR PaymentKEEHANTEONG20261023HLBBMYKL030OQR29837640','Payment to KEEHANTEONG','out',9.0000,305.3200,null,'history:2:2026-10-23:2'),
(2,'2026-10-23',null,null,3,'purchase','QR PaymentONGCHENGHUA20261023HLBBMYKL040OQR29077187','Payment to ONGCHENGHUA','out',7.0000,298.3200,null,'history:2:2026-10-23:3'),
(2,'2026-10-24',null,null,1,'purchase','QR PaymentSIVAGANESA/LMUTHUSAMYN20261024HLBBMYKL040OQR31537216','Payment to SIVAGANESA/LMUTHUSAMYN','out',7.2000,291.1200,null,'history:2:2026-10-24:1'),
(2,'2026-10-24',null,null,2,'transfer','Fund transferOOI CHIN PING20261024HLBBMYKL010ORM39542658','To account (pending match)','out',50.0000,241.1200,null,'history:2:2026-10-24:2'),
(2,'2026-10-26',null,null,1,'transfer','Fund transferOOI CHIN PING20261026HLBBMYKL010ORM41529432','To account (pending match)','out',100.0000,141.1200,null,'history:2:2026-10-26:1'),
(2,'2026-10-26',null,null,2,'purchase','QR PaymentNUN DESSERT ENTERPRISE20261026HLBBMYKL030OQR33409941','Payment to NUN DESSERT ENTERPRISE','out',6.5000,134.6200,null,'history:2:2026-10-26:2'),
(2,'2026-10-27',null,null,1,'purchase','QR PaymentCHINWOEIJIAN20261027HLBBMYKL040OQR34792485','Payment to CHINWOEIJIAN','out',5.0000,129.6200,null,'history:2:2026-10-27:1'),
(2,'2026-10-27',null,null,2,'purchase','QR PaymentTANJITPAY20261027HLBBMYKL040OQR34498076','Payment to TANJITPAY','out',3.7000,125.9200,null,'history:2:2026-10-27:2'),
(2,'2026-10-28',null,null,1,'purchase','QR PaymentFOOMEELAN20261028HLBBMYKL040OQR36569843','Payment to FOOMEELAN','out',6.0000,119.9200,null,'history:2:2026-10-28:1'),
(2,'2026-10-28',null,null,2,'purchase','QR PaymentLIMPOHSEE20261028HLBBMYKL030OQR36163663','Payment to LIMPOHSEE','out',7.0000,112.9200,null,'history:2:2026-10-28:2'),
(2,'2026-10-28',null,null,3,'purchase','QR PaymentSIN HONG RESTAURANT20261028HLBBMYKL030OQR35864053','Payment to SIN HONG RESTAURANT','out',4.6000,108.3200,null,'history:2:2026-10-28:3'),
(2,'2026-10-29',null,null,1,'salary','October 2026 SalaryOptional DetailsMAX SYSTEM SOLUTION SDN BHDECMS 30010516552026102909740372000075667','Salary','in',3631.7500,3740.0700,null,'history:2:2026-10-29:1'),
(2,'2026-10-29',null,null,2,'purchase','QR PaymentCHINWOEIJIAN20261029HLBBMYKL040OQR37578590','Payment to CHINWOEIJIAN','out',4.0000,3736.0700,null,'history:2:2026-10-29:2'),
(2,'2026-10-29',null,null,3,'purchase','QR PaymentTANJITPAY20261029HLBBMYKL040OQR37264135','Payment to TANJITPAY','out',4.0000,3732.0700,null,'history:2:2026-10-29:3'),
(2,'2026-10-30',null,null,1,'purchase','QR PaymentLEONWEIJUN20261030HLBBMYKL030OQR39464663','Payment to LEONWEIJUN','out',14.4000,3717.6700,null,'history:2:2026-10-30:1'),
(2,'2026-10-30',null,null,2,'purchase','QR PaymentLIMHOWKHIAM20261030HLBBMYKL030OQR38629197','Payment to LIMHOWKHIAM','out',6.5000,3711.1700,null,'history:2:2026-10-30:2'),
(2,'2026-10-31',null,null,1,'purchase','QR PaymentOIWAHMENG20261031HLBBMYKL030OQR40372560','Payment to OIWAHMENG','out',6.5000,3704.6700,null,'history:2:2026-10-31:1'),
(2,'2026-10-31',null,null,2,'purchase','QR PaymentHOCHIAYEONG20261031HLBBMYKL030OQR40383509','Payment to HOCHIAYEONG','out',7.0000,3697.6700,null,'history:2:2026-10-31:2'),
(2,'2026-11-01',null,null,1,'purchase','QR PaymentMACALLUMOCEANENTERPRISE20261101HLBBMYKL030OQR42381264','Payment to MACALLUMOCEANENTERPRISE','out',38.0000,3659.6700,null,'history:2:2026-11-01:1'),
(2,'2026-11-01',null,null,2,'transfer','Fund transferPAY CARDOOI CHIN PING20261101HLBBMYKL010ORM47401422','To PBE','out',88.9100,3570.7600,null,'history:2:2026-11-01:2'),
(2,'2026-11-01',null,null,3,'purchase','QR PaymentTANJITPAY20261101HLBBMYKL040OQR41946051','Payment to TANJITPAY','out',3.7000,3567.0600,null,'history:2:2026-11-01:3'),
(2,'2026-11-01',null,null,4,'purchase','QR PaymentSAELEENAJU20261101HLBBMYKL040OQR41895940','Payment to SAELEENAJU','out',6.0000,3561.0600,null,'history:2:2026-11-01:4'),
(2,'2026-11-02',null,null,1,'purchase','QR PaymentKEEHANTEONG20261102HLBBMYKL030OQR44044208','Payment to KEEHANTEONG','out',9.0000,3552.0600,null,'history:2:2026-11-02:1'),
(2,'2026-11-02',null,null,2,'purchase','QR PaymentLIMPOHSEE20261102HLBBMYKL030OQR43561770','Payment to LIMPOHSEE','out',7.0000,3545.0600,null,'history:2:2026-11-02:2'),
(2,'2026-11-02',null,null,3,'ptptn','Y20260002726720PTPTN APPS DD ELMASII2611029611392','PTPTN payment','out',121.7000,3423.3600,null,'history:2:2026-11-02:3'),
(2,'2026-11-02',null,null,4,'purchase','QR PaymentSIN HONG RESTAURANT20261102HLBBMYKL030OQR43238092','Payment to SIN HONG RESTAURANT','out',4.6000,3418.7600,null,'history:2:2026-11-02:4'),
(2,'2026-11-03',null,null,1,'rental','Fund transferRENTAL NOV 2026CHEAM EAK KEAT20261103HLBBMYKL010ORM50286339','Rental Nov 2026','out',432.4000,2986.3600,null,'history:2:2026-11-03:1'),
(2,'2026-11-03',null,null,2,'purchase','4159199862QSR STORES SDN BHD 032611031744340993','Payment to merchant (pending name)','out',9.9900,2976.3700,null,'history:2:2026-11-03:2'),
(2,'2026-11-03',null,null,3,'purchase','QR PaymentCHINWOEIJIAN20261103HLBBMYKL040OQR44992913','Payment to CHINWOEIJIAN','out',4.0000,2972.3700,null,'history:2:2026-11-03:3'),
(2,'2026-11-03',null,null,4,'purchase','QR PaymentONGCHENGHUA20261103HLBBMYKL040OQR44684118','Payment to ONGCHENGHUA','out',7.0000,2965.3700,null,'history:2:2026-11-03:4'),
(2,'2026-11-03',null,null,5,'transfer','Fund transferFD PURPOSEOOI CHIN PING20261103HLBBMYKL010ORM49319648','To PBE','out',2000.0000,965.3700,null,'history:2:2026-11-03:5'),
(2,'2026-11-04',null,null,1,'purchase','QR PaymentLIMPOHSEE20261104HLBBMYKL030OQR46970438','Payment to LIMPOHSEE','out',7.0000,958.3700,null,'history:2:2026-11-04:1'),
(2,'2026-11-04',null,null,2,'purchase','QR PaymentMD SHAIFUL ISLAM20261104HLBBMYKL030OQR46942506','Payment to MD SHAIFUL ISLAM','out',3.5000,954.8700,null,'history:2:2026-11-04:2'),
(2,'2026-11-04',null,null,3,'purchase','QR PaymentSIN HONG RESTAURANT20261104HLBBMYKL030OQR46137200','Payment to SIN HONG RESTAURANT','out',3.7000,951.1700,null,'history:2:2026-11-04:3'),
(2,'2026-11-05',null,null,1,'purchase','QR Payment99 SPEEDMART20261105HLBBMYKL030OQR48497457','Payment to 99 SPEEDMART','out',5.7500,945.4200,null,'history:2:2026-11-05:1'),
(2,'2026-11-05',null,null,2,'purchase','QR PaymentLEONWEIJUN20261105HLBBMYKL030OQR48044227','Payment to LEONWEIJUN','out',10.9000,934.5200,null,'history:2:2026-11-05:2'),
(2,'2026-11-05',null,null,3,'purchase','QR PaymentTANJITPAY20261105HLBBMYKL040OQR47643211','Payment to TANJITPAY','out',3.7000,930.8200,null,'history:2:2026-11-05:3'),
(2,'2026-11-06',null,null,1,'purchase','4167550469QSR STORES SDN BHD 032611061754020362','Payment to merchant (pending name)','out',7.9900,922.8300,null,'history:2:2026-11-06:1'),
(2,'2026-11-06',null,null,2,'purchase','QR PaymentCHINWOEIJIAN20261106HLBBMYKL040OQR49575476','Payment to CHINWOEIJIAN','out',5.0000,917.8300,null,'history:2:2026-11-06:2'),
(2,'2026-11-07',null,null,1,'purchase','QR PaymentMIX - ICON CITY20261107HLBBMYKLA30OQR87001851','Payment to MIX - ICON CITY','out',3.9000,913.9300,null,'history:2:2026-11-07:1'),
(2,'2026-11-07',null,null,2,'transfer','Fund transferICON CITYOOI CHIN PING20261107HLBBMYKL010ORM54669298','To account (pending match)','out',50.0000,863.9300,null,'history:2:2026-11-07:2'),
(2,'2026-11-09',null,null,1,'purchase','QR PaymentHARBOR HAIR STUDIO20261109HLBBMYKL030OQR04137279','Payment to HARBOR HAIR STUDIO','out',30.0000,833.9300,null,'history:2:2026-11-09:1'),
(2,'2026-11-10',null,null,1,'purchase','QR PaymentTANJITPAY20261110HLBBMYKL040OQR04908938','Payment to TANJITPAY','out',3.7000,830.2300,null,'history:2:2026-11-10:1'),
(2,'2026-11-11',null,null,1,'purchase','QR PaymentCHINWOEIJIAN20261111HLBBMYKL040OQR06641739','Payment to CHINWOEIJIAN','out',3.5000,826.7300,null,'history:2:2026-11-11:1'),
(2,'2026-11-11',null,null,2,'purchase','4180015949QSR STORES SDN BHD 032611111107510690','Payment to merchant (pending name)','out',28.4900,798.2400,null,'history:2:2026-11-11:2'),
(2,'2026-11-11',null,null,3,'purchase','QR PaymentLIMHOWKHIAM20261111HLBBMYKL030OQR06352066','Payment to LIMHOWKHIAM','out',7.0000,791.2400,null,'history:2:2026-11-11:3'),
(2,'2026-11-12',null,null,1,'purchase','QR PaymentMOHD SHARIZAL BIN CHE AMA20261112HLBBMYKL040OQR08055071','Payment to MOHD SHARIZAL BIN CHE AMA','out',6.0000,785.2400,null,'history:2:2026-11-12:1'),
(2,'2026-11-12',null,null,2,'purchase','QR PaymentSIN HONG RESTAURANT20261112HLBBMYKL030OQR07722148','Payment to SIN HONG RESTAURANT','out',2.3000,782.9400,null,'history:2:2026-11-12:2'),
(2,'2026-11-13',null,null,1,'purchase','QR PaymentMD SHAIFUL ISLAM20261113HLBBMYKL030OQR09842837','Payment to MD SHAIFUL ISLAM','out',3.5000,779.4400,null,'history:2:2026-11-13:1'),
(2,'2026-11-13',null,null,2,'purchase','QR PaymentNGSHISHYUAN20261113HLBBMYKL030OQR09441800','Payment to NGSHISHYUAN','out',7.0000,772.4400,null,'history:2:2026-11-13:2'),
(2,'2026-11-13',null,null,3,'purchase','QR PaymentLIMHOWKHIAM20261113HLBBMYKL030OQR09129025','Payment to LIMHOWKHIAM','out',6.5000,765.9400,null,'history:2:2026-11-13:3'),
(2,'2026-11-14',null,null,1,'purchase','QR PaymentSUMMERICEHOUSE20261114HLBBMYKL030OQR11323387','Payment to SUMMERICEHOUSE','out',2.0000,763.9400,null,'history:2:2026-11-14:1'),
(2,'2026-11-14',null,null,2,'transfer','Fund transferOOI CHIN PING20261114HLBBMYKL010ORM60049561','To account (pending match)','out',100.0000,663.9400,null,'history:2:2026-11-14:2'),
(2,'2026-11-16',null,null,1,'purchase','QR PaymentLEONWEIJUN20261116HLBBMYKL030OQR13601104','Payment to LEONWEIJUN','out',10.9000,653.0400,null,'history:2:2026-11-16:1'),
(2,'2026-11-16',null,null,2,'purchase','QR PaymentLIMHOWKHIAM20261116HLBBMYKL030OQR13221978','Payment to LIMHOWKHIAM','out',7.0000,646.0400,null,'history:2:2026-11-16:2'),
(2,'2026-11-17',null,null,1,'purchase','QR PaymentKEEHANTEONG20261117HLBBMYKL030OQR15312076','Payment to KEEHANTEONG','out',9.0000,637.0400,null,'history:2:2026-11-17:1'),
(2,'2026-11-17',null,null,2,'purchase','QR PaymentTANJITPAY20261117HLBBMYKL040OQR14521905','Payment to TANJITPAY','out',3.7000,633.3400,null,'history:2:2026-11-17:2'),
(2,'2026-11-18',null,null,1,'purchase','QR Payment99 SPEEDMART20261118HLBBMYKL030OQR16867641','Payment to 99 SPEEDMART','out',33.8000,599.5400,null,'history:2:2026-11-18:1'),
(2,'2026-11-18',null,null,2,'purchase','QR PaymentSEA VIEW KOPITIAM20261118HLBBMYKLA30OQR99869486','Payment to SEA VIEW KOPITIAM','out',2.4000,597.1400,null,'history:2:2026-11-18:2'),
(2,'2026-11-18',null,null,3,'purchase','QR PaymentDAMBOONKET20261118HLBBMYKL040OQR16261214','Payment to DAMBOONKET','out',9.0000,588.1400,null,'history:2:2026-11-18:3'),
(2,'2026-11-18',null,null,4,'purchase','QR PaymentSIN HONG RESTAURANT20261118HLBBMYKL030OQR15909007','Payment to SIN HONG RESTAURANT','out',5.3000,582.8400,null,'history:2:2026-11-18:4'),
(2,'2026-11-19',null,null,1,'purchase','QR PaymentAUNGSANPHYO20261119HLBBMYKL040OQR17550222','Payment to AUNGSANPHYO','out',8.0000,574.8400,null,'history:2:2026-11-19:1'),
(2,'2026-11-19',null,null,2,'purchase','QR PaymentONGCHENGHUA20261119HLBBMYKL040OQR17168718','Payment to ONGCHENGHUA','out',7.0000,567.8400,null,'history:2:2026-11-19:2'),
(2,'2026-11-20',null,null,1,'purchase','QR PaymentTANKAHCHUAN20261120HLBBMYKL040OQR19277824','Payment to TANKAHCHUAN','out',8.0000,559.8400,null,'history:2:2026-11-20:1'),
(2,'2026-11-20',null,null,2,'purchase','QR PaymentMD SHAIFUL ISLAM20261120HLBBMYKL030OQR19285688','Payment to MD SHAIFUL ISLAM','out',3.5000,556.3400,null,'history:2:2026-11-20:2'),
(2,'2026-11-20',null,null,3,'purchase','QR PaymentCHINWOEIJIAN20261120HLBBMYKL040OQR18873568','Payment to CHINWOEIJIAN','out',6.0000,550.3400,null,'history:2:2026-11-20:3'),
(2,'2026-11-20',null,null,4,'purchase','QR PaymentTANJITPAY20261120HLBBMYKL040OQR18543020','Payment to TANJITPAY','out',4.0000,546.3400,null,'history:2:2026-11-20:4');
create temporary table account_history_balances (
  sub_account_id bigint,month date,balance_date date,balance numeric(20,4),status text
) on commit drop;
insert into account_history_balances values
(2,'2026-09-01','2026-09-30',3670.7000,'provisional'),
(2,'2026-10-01','2026-10-31',3697.6700,'provisional'),
(2,'2026-11-01','2026-11-30',546.3400,'provisional');
lock table public.zyfn_transactions,public.zyfn_monthly_balances in share row exclusive mode;
do $$
begin
  if exists (
    select 1 from (values (1,1,'savings'),(2,2,'savings'),(3,3,'savings'),
      (4,4,'wallet'),(5,4,'go_plus'),(6,6,'card'),(7,7,'card'),(8,8,'card'),(9,9,'card')) e(id,account_id,code)
    left join public.zyfn_sub_accounts s on s.id=e.id
    where e.id in (2) and (s.account_id,s.code) is distinct from (e.account_id,e.code)
  ) then raise exception 'Account seed mapping missing or different'; end if;
  
  if exists (
    select 1 from account_history_txns seed join public.zyfn_transactions saved
      using (sub_account_id,import_key)
    where (saved.date,saved.posted_date,saved.time,saved.sort_no,saved.type,saved.description,saved.detail,saved.direction,saved.amount,saved.balance,saved.bank_ref)
      is distinct from (seed.date,seed.posted_date,seed.time,seed.sort_no,seed.type,seed.description,seed.detail,seed.direction,seed.amount,seed.balance,seed.bank_ref)
  ) then raise exception 'Existing transaction differs; review before importing'; end if;
  if exists (
    select 1 from account_history_balances seed join public.zyfn_monthly_balances saved
      using (sub_account_id,month)
    where (saved.balance_date,saved.balance,saved.status)
      is distinct from (seed.balance_date,seed.balance,seed.status)
  ) then raise exception 'Existing monthly balance differs; review before importing'; end if;
end;
$$;
insert into public.zyfn_transactions (sub_account_id,date,posted_date,time,sort_no,type,description,detail,direction,amount,balance,bank_ref,import_key)
select sub_account_id,date,posted_date,time,sort_no,type,description,detail,direction,amount,balance,bank_ref,import_key from account_history_txns
on conflict (sub_account_id,import_key) do nothing;
insert into public.zyfn_monthly_balances (sub_account_id,month,balance_date,balance,status)
select sub_account_id,month,balance_date,balance,status from account_history_balances
on conflict (sub_account_id,month) do nothing;
select sub_account_id,count(*) as supplied_transactions from account_history_txns
group by sub_account_id order by sub_account_id;
commit;
