import json,re,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','src','i18n','locales')  # run: python3 scripts/i18n/i18n_gen.py, then node scripts/draft-pl.mjs
def put(tree,path,en,pl):
    ks=path.split('.')
    for side,val in (('en',en),('pl',pl)):
        d=tree[side]
        for k in ks[:-1]: d=d.setdefault(k,{})
        d[ks[-1]]=val
def build(pairs):
    tree={'en':{},'pl':{}}
    for k,(en,pl) in pairs.items(): put(tree,k,en,pl)
    return tree
C={}
C['skip']=("Skip to main content","Przejdź do treści głównej")
C['brand.descriptor']=("A platform connecting Polish and Filipino entrepreneurs, investors, and institutions.","Platforma łącząca polskich i filipińskich przedsiębiorców, inwestorów oraz instytucje.")
C['brand.homeLabel']=("PCCP, home page","PCCP, strona główna")
for k,en,pl in [
 ('home','Home','Strona główna'),('about','About PCCP','O PCCP'),('overview','Overview','Przegląd'),('missionVision','Mission and Vision','Misja i wizja'),
 ('goals','Goals','Cele'),('history','History','Historia'),('leadership','Leadership','Zarząd'),('membership','Membership','Członkostwo'),
 ('whyJoin','Why Join','Dlaczego warto dołączyć'),('corporate','Corporate','Korporacyjne'),('individual','Individual','Indywidualne'),('institutional','Institutional Partner','Partner instytucjonalny'),
 ('apply','Apply','Złóż wniosek'),('trade','Trade & Investment','Handel i inwestycje'),('events','Events','Wydarzenia'),('news','News','Aktualności'),
 ('contact','Contact','Kontakt'),('primary','Main navigation','Nawigacja główna'),('menu','Menu','Menu'),('closeMenu','Close menu','Zamknij menu'),('openMenu','Open menu','Otwórz menu'),
 ('breadcrumb','Breadcrumb','Ścieżka nawigacji'),('moreIn','More in this section','Więcej w tej sekcji'),
]: C['nav.'+k]=(en,pl)
C['trade.poland-philippines-cooperation']=("Poland-Philippines Business Cooperation","Współpraca biznesowa Polska-Filipiny")
C['trade.doing-business-in-the-philippines']=("Doing Business in the Philippines","Prowadzenie biznesu na Filipinach")
C['trade.doing-business-in-poland']=("Doing Business in Poland","Prowadzenie biznesu w Polsce")
C['trade.investment-opportunities']=("Investment Opportunities","Możliwości inwestycyjne")
C['trade.networking-partnerships']=("Business Networking and Partnerships","Networking biznesowy i partnerstwa")
for k,en,pl in [
 ('becomeMember','Become a Member','Zostań członkiem'),('contactPccp','Contact PCCP','Skontaktuj się z PCCP'),('learnMore','Learn more','Dowiedz się więcej'),
 ('readMore','Read more','Czytaj dalej'),('viewAll','View all','Zobacz wszystkie'),('backTo','Back to {{page}}','Wróć do: {{page}}'),('emailUs','Email PCCP','Napisz do PCCP'),
 ('exploreMembership','Explore Membership','Poznaj członkostwo'),('applyMembership','Apply for Membership','Złóż wniosek o członkostwo'),('discoverPccp','Discover PCCP','Poznaj PCCP'),
 ('close','Close','Zamknij'),('previous','Previous','Poprzednia'),('next','Next','Następna'),('openLink','Opens in a new tab','Otwiera się w nowej karcie'),('backToTop','Back to top','Wróć na górę'),
]: C['btn.'+k]=(en,pl)
C['lang.label']=("Language","Język"); C['lang.en']=("English","English"); C['lang.pl']=("Polski","Polski")
C['lang.switchTo']=("Switch to Polish","Przełącz na język polski")  # label shown in EN; PL view uses lang.switchToEn
C['lang.switchToEn']=("Switch to English","Przełącz na język angielski")
C['footer.explore']=("Explore","Poznaj"); C['footer.membership']=("Membership","Członkostwo"); C['footer.contact']=("Contact","Kontakt"); C['footer.legal']=("Legal","Informacje prawne"); C['footer.follow']=("Follow PCCP","Obserwuj PCCP")
C['footer.privacy']=("Privacy Policy","Polityka prywatności")
C['footer.rights']=("© {{year}} Polish Chamber of Commerce in the Philippines. All rights reserved.","© {{year}} Polska Izba Handlowa na Filipinach. Wszelkie prawa zastrzeżone.")
C['footer.credit']=("Website by ALTAVENTURES","Strona wykonana przez ALTAVENTURES")
C['placeholder.awaiting']=("Awaiting PCCP approval","Oczekuje na zatwierdzenie przez PCCP")
C['placeholder.contactForDetails']=("Contact PCCP for details","Skontaktuj się z PCCP, aby poznać szczegóły")
C['notice.untranslated']=("This page has not yet been translated into Polish. The English version is shown.","Ta strona nie została jeszcze przetłumaczona na język polski. Wyświetlana jest wersja angielska.")
C['notice.untranslatedShort']=("English","Po angielsku")
C['notice.draftPolicy']=("Draft, pending approval by PCCP. This text is not yet a final, legally approved document.","Wersja robocza, oczekuje na zatwierdzenie przez PCCP. Ten tekst nie jest jeszcze ostatecznym, zatwierdzonym prawnie dokumentem.")
C['date.posted']=("Posted {{date}}","Opublikowano {{date}}")
C['date.reported']=("Reported {{date}}","Opisano {{date}}")
C['date.range']=("{{start}} to {{end}}","{{start}} do {{end}}")
C['nf.title']=("Page not found","Nie znaleziono strony")
C['nf.body']=("The page you are looking for does not exist or has moved. These links may help.","Strona, której szukasz, nie istnieje lub została przeniesiona. Pomocne mogą być poniższe linki.")
C['channels.email']=("Email","E-mail"); C['channels.address']=("Address","Adres"); C['channels.phone']=("Phone","Telefon"); C['channels.hours']=("Hours","Godziny"); C['channels.linkedin']=("LinkedIn","LinkedIn"); C['channels.instagram']=("Instagram","Instagram"); C['channels.facebook']=("Facebook","Facebook")
C['channels.openMap']=("Open in maps","Otwórz na mapie")
C['channels.sensitive']=("Please do not send identity documents, financial details, or other sensitive personal data by email.","Prosimy nie przesyłać pocztą elektroniczną dokumentów tożsamości, danych finansowych ani innych danych wrażliwych.")
C['gallery.open']=("Open photograph {{n}} of {{total}}","Otwórz zdjęcie {{n}} z {{total}}"); C['gallery.title']=("Photograph viewer","Przeglądarka zdjęć")
C['gallery.prev']=("Previous photograph","Poprzednie zdjęcie"); C['gallery.next']=("Next photograph","Następne zdjęcie")
C['brand.seal']=("Polish Chamber of Commerce in the Philippines","Polska Izba Handlowa na Filipinach")
C['video.pause']=("Pause background video","Wstrzymaj wideo w tle"); C['video.play']=("Play background video","Odtwórz wideo w tle")
C['time.local']=("Local time","Czas lokalny"); C['time.warsaw']=("Warsaw","Warszawa"); C['time.manila']=("Manila","Manila")
c=build(C)
cm=c
P={}
P['seo.home.title']=("PCCP | Polish Chamber of Commerce in the Philippines","PCCP | Polska Izba Handlowa na Filipinach")
P['seo.home.desc']=("PCCP is a platform connecting Polish and Filipino entrepreneurs, investors, and institutions, supporting trade, investment, and partnership between Poland and the Philippines.","PCCP to platforma łącząca polskich i filipińskich przedsiębiorców, inwestorów i instytucje, wspierająca handel, inwestycje i partnerstwo między Polską a Filipinami.")
P['seo.about.title']=("About PCCP","O PCCP"); P['seo.about.desc']=("Who the Polish Chamber of Commerce in the Philippines is, who it serves, and how it supports Polish-Philippine business cooperation.","Kim jest Polska Izba Handlowa na Filipinach, komu służy i jak wspiera polsko-filipińską współpracę gospodarczą.")
P['seo.missionVision.title']=("Mission and Vision","Misja i wizja"); P['seo.missionVision.desc']=("The mission of the Polish Chamber of Commerce in the Philippines.","Misja Polskiej Izby Handlowej na Filipinach.")
P['seo.goals.title']=("Goals and Objectives","Cele i zadania"); P['seo.goals.desc']=("The goals of PCCP: supporting businesses, facilitating networking, collaborating with institutions, and raising the visibility of Polish products in Southeast Asia.","Cele PCCP: wspieranie firm, ułatwianie kontaktów, współpraca z instytucjami i zwiększanie widoczności polskich produktów w Azji Południowo-Wschodniej.")
P['seo.history.title']=("History and Milestones","Historia i kamienie milowe"); P['seo.history.desc']=("Dated activities of the Polish Chamber of Commerce in the Philippines, drawn from its published news.","Datowane działania Polskiej Izby Handlowej na Filipinach, oparte na opublikowanych aktualnościach.")
P['seo.leadership.title']=("Leadership","Zarząd"); P['seo.leadership.desc']=("The leadership of the Polish Chamber of Commerce in the Philippines.","Kierownictwo Polskiej Izby Handlowej na Filipinach.")
P['seo.membership.title']=("Membership","Członkostwo"); P['seo.membership.desc']=("Membership of the Polish Chamber of Commerce in the Philippines is corporate: it is open to companies and organizations.","Członkostwo w Polskiej Izbie Handlowej na Filipinach ma charakter korporacyjny: jest przeznaczone dla firm i organizacji.")
P['seo.apply.title']=("Apply for Membership","Złóż wniosek o członkostwo"); P['seo.apply.desc']=("Apply online for membership of the Polish Chamber of Commerce in the Philippines: local company, foreign company or supporting membership.","Złóż online wniosek o członkostwo w Polskiej Izbie Handlowej na Filipinach: członkostwo firmy lokalnej, firmy zagranicznej lub wspierające.")
P['seo.trade.title']=("Trade and Investment","Handel i inwestycje"); P['seo.trade.desc']=("Trade and investment between Poland and the Philippines: cooperation, doing business in both markets, investment, and networking.","Handel i inwestycje między Polską a Filipinami: współpraca, prowadzenie biznesu na obu rynkach, inwestycje i networking.")
P['seo.events.title']=("Events and Activities","Wydarzenia i działania"); P['seo.events.desc']=("Business events, delegations, and community gatherings of the Polish Chamber of Commerce in the Philippines.","Wydarzenia biznesowe, delegacje i spotkania społeczności Polskiej Izby Handlowej na Filipinach.")
P['seo.news.title']=("News and Announcements","Aktualności i ogłoszenia"); P['seo.news.desc']=("News and announcements from the Polish Chamber of Commerce in the Philippines.","Aktualności i ogłoszenia Polskiej Izby Handlowej na Filipinach.")
P['seo.contact.title']=("Contact PCCP","Kontakt z PCCP"); P['seo.contact.desc']=("Contact the Polish Chamber of Commerce in the Philippines by email or through its listed channels.","Skontaktuj się z Polską Izbą Handlową na Filipinach pocztą elektroniczną lub przez wskazane kanały.")
P['seo.privacy.title']=("Privacy Policy","Polityka prywatności"); P['seo.privacy.desc']=("How the Polish Chamber of Commerce in the Philippines handles personal data on this website. Draft pending approval.","Jak Polska Izba Handlowa na Filipinach przetwarza dane osobowe na tej stronie. Wersja robocza oczekująca na zatwierdzenie.")
P['seo.notFound.title']=("Page not found","Nie znaleziono strony"); P['seo.notFound.desc']=("The page you are looking for does not exist.","Strona, której szukasz, nie istnieje.")
# HOME
H={}
H['hero.eyebrow']=("Polish Chamber of Commerce in the Philippines","Polska Izba Handlowa na Filipinach")
H['hero.title']=("Connecting Poland and the Philippines Through Business and Partnership.","Łączymy Polskę i Filipiny poprzez biznes i partnerstwo.")
H['hero.body']=("Discover opportunities for trade, investment, collaboration, and meaningful business relationships between Poland and the Philippines.","Odkryj możliwości w zakresie handlu, inwestycji, współpracy i wartościowych relacji biznesowych między Polską a Filipinami.")
H['hero.mapLabel']=("Map showing a link between Warsaw and Manila","Mapa przedstawiająca połączenie między Warszawą a Manilą")
H['intro.eyebrow']=("About PCCP","O PCCP"); H['intro.title']=("Your bridge between two markets.","Twój most między dwoma rynkami."); H['intro.cta']=("Learn More About PCCP","Dowiedz się więcej o PCCP")
H['intro.caption']=("The launch of PCCP at Ascott BGC, Manila, 25 November 2025.","Inauguracja PCCP w Ascott BGC w Manili, 25 listopada 2025 r.")
H['intro.imageAlt']=("Guests and organizers at the launch of the Polish Chamber of Commerce in the Philippines.","Goście i organizatorzy inauguracji Polskiej Izby Handlowej na Filipinach.")
H['does.eyebrow']=("What PCCP does","Czym zajmuje się PCCP"); H['does.title']=("What PCCP opens up for your business.","Co PCCP otwiera przed Twoją firmą.")
D=[("Business Networking","Networking biznesowy","Meet Polish and Filipino entrepreneurs, investors, and institutions through PCCP's networking and B2B meetings.","Poznaj polskich i filipińskich przedsiębiorców, inwestorów oraz instytucje podczas spotkań networkingowych i B2B organizowanych przez PCCP."),
("Trade and Investment","Handel i inwestycje","Enter the Philippine market from Poland, or find partners in Poland and the European Union from the Philippines, with the chamber's support.","Wejdź na rynek filipiński z Polski albo znajdź partnerów w Polsce i Unii Europejskiej z Filipin, ze wsparciem izby."),
("Institutional Cooperation","Współpraca instytucjonalna","Work alongside the public institutions PCCP cooperates with, including the Polish Embassy, the Polish Investment and Trade Agency (PAIH), and local chambers.","Działaj obok instytucji publicznych, z którymi współpracuje PCCP, w tym Ambasady RP, Polskiej Agencji Inwestycji i Handlu (PAIH) oraz lokalnych izb gospodarczych."),
("Business Delegations","Delegacje biznesowe","Take part in visits and investment missions that put your company in direct contact with Philippine cities and companies.","Weź udział w wizytach i misjach inwestycyjnych, które dają Twojej firmie bezpośredni kontakt z filipińskimi miastami i przedsiębiorstwami."),
("Events and Knowledge Sharing","Wydarzenia i wymiana wiedzy","Show your expertise and products at business events, trade fairs, and community gatherings across Southeast Asia.","Pokaż swoją wiedzę i produkty podczas wydarzeń biznesowych, targów i spotkań społeczności w Azji Południowo-Wschodniej."),
("A Community of Members","Społeczność członków","Join professionals and businesses committed to building stronger Polish-Philippine relations.","Dołącz do profesjonalistów i firm zaangażowanych w budowanie silniejszych relacji polsko-filipińskich.")]
for i,(te,tp,be,bp) in enumerate(D):
    H[f'does.items.{i}.title']=(te,tp); H[f'does.items.{i}.body']=(be,bp)
H['does.note']=("Whether you are a Polish company looking at the Philippines or a Filipino company looking at Poland and Europe, this is where the chamber works for you.","Niezależnie od tego, czy jesteś polską firmą zainteresowaną Filipinami, czy filipińską firmą patrzącą na Polskę i Europę, tutaj izba pracuje dla Ciebie.")
H['bridge.eyebrow']=("The Poland-Philippines connection","Połączenie Polska-Filipiny"); H['bridge.title']=("Where Polish and Philippine Business Meet.","Tam, gdzie spotyka się polski i filipiński biznes.")
H['bridge.body']=("PCCP works where two business communities meet: companies, local governments, public institutions, and professional networks in Poland and the Philippines. The milestones below come from news published by the chamber.","PCCP działa tam, gdzie spotykają się dwie społeczności biznesowe: firmy, samorządy, instytucje publiczne i sieci zawodowe w Polsce i na Filipinach. Poniższe wydarzenia pochodzą z aktualności opublikowanych przez izbę.")
H['bridge.timeline']=("Read the full timeline","Zobacz pełną oś czasu"); H['bridge.trade']=("Trade & Investment","Handel i inwestycje"); H['bridge.tradeCta']=("Explore trade and investment","Poznaj handel i inwestycje")
H['leadership.eyebrow']=("Leadership","Zarząd"); H['leadership.title']=("The people you will work with.","Ludzie, z którymi będziesz współpracować."); H['leadership.cta']=("Meet the leadership","Poznaj zarząd")
H['activity.eyebrow']=("In the field","W terenie"); H['activity.title']=("Recent activity from the chamber.","Ostatnie działania izby."); H['activity.cta']=("See all news and events","Zobacz wszystkie aktualności i wydarzenia")
H['membership.eyebrow']=("Membership","Członkostwo"); H['membership.title']=("Bring your company into the chamber.","Wprowadź swoją firmę do izby."); H['membership.note']=("Eligibility, benefits, and fees are being confirmed with PCCP.","Zasady członkostwa, korzyści i opłaty są ustalane z PCCP.")
H['news.eyebrow']=("News","Aktualności"); H['news.title']=("Latest from the chamber","Najnowsze wieści z izby"); H['news.empty']=("No announcements have been published yet.","Nie opublikowano jeszcze żadnych ogłoszeń.")
H['events.eyebrow']=("Events","Wydarzenia"); H['events.title']=("Upcoming Events","Nadchodzące wydarzenia"); H['events.empty']=("No upcoming events have been announced yet.","Nie ogłoszono jeszcze nadchodzących wydarzeń."); H['events.cta']=("View events and activities","Zobacz wydarzenia i działania")
H['cta.title']=("Let's build stronger business connections.","Budujmy silniejsze relacje biznesowe."); H['cta.body']=("Feel free to ask us anything about business opportunities, partnerships, and trade between Poland and the Philippines.","Zachęcamy do zadawania pytań dotyczących możliwości biznesowych, partnerstw i handlu między Polską a Filipinami.")
H['intro.body']=("PCCP connects Polish and Filipino entrepreneurs, investors, and institutions. It was established to strengthen bilateral relations and business exchange between Poland and the Philippines, and it supports companies like yours through networking, trade facilitation, promotion of Polish products, and cooperation with local partners.","PCCP łączy polskich i filipińskich przedsiębiorców, inwestorów oraz instytucje. Została założona, aby wzmacniać relacje dwustronne i wymianę gospodarczą między Polską a Filipinami, i wspiera firmy takie jak Twoja poprzez networking, ułatwienia w handlu, promocję polskich produktów oraz współpracę z lokalnymi partnerami.")
H['intro.facts.launched']=("Launched","Inauguracja"); H['intro.facts.launchedValue']=("25 November 2025, Ascott BGC, Manila","25 listopada 2025 r., Ascott BGC, Manila")
H['intro.facts.support']=("Launched with","Inaugurację wsparli"); H['intro.facts.supportValue']=("ZBH Manila, with the support of the Polish Embassy in Manila","ZBH Manila, przy wsparciu Ambasady RP w Manili")
H['intro.facts.base']=("Based in","Siedziba"); H['intro.facts.baseValue']=("Intramuros, Manila","Intramuros, Manila")
H['leadership.lede']=("Together with an advisory board and founding members, PCCP's leadership brings the Polish and Filipino business communities together.","Wraz z radą doradczą i członkami założycielami zarząd PCCP łączy polską i filipińską społeczność biznesową.")
H['membership.lede']=("Membership is for companies and organizations. As published by PCCP, members can expect:","Członkostwo jest przeznaczone dla firm i organizacji. Zgodnie z informacjami PCCP członkowie mogą liczyć na:")
H['membership.imageAlt']=("Guests exchanging business cards at the launch of PCCP in Manila.","Goście wymieniający się wizytówkami podczas inauguracji PCCP w Manili.")
H['cities.title']=("Two countries, one partnership.","Dwa kraje, jedno partnerstwo."); H['cities.poland']=("Poland","Polska"); H['cities.philippines']=("The Philippines","Filipiny")
# ABOUT
A={}
A['title']=("About PCCP","O PCCP"); A['lede']=("The Polish Chamber of Commerce in the Philippines connects Polish and Filipino entrepreneurs, investors, and institutions.","Polska Izba Handlowa na Filipinach łączy polskich i filipińskich przedsiębiorców, inwestorów oraz instytucje.")
A['who.title']=("Who we are","Kim jesteśmy"); A['serve.title']=("Who we serve","Komu służymy"); A['serve.body']=("Polish and Filipino entrepreneurs, investors, and institutions, and the companies that want to do business across both markets.","Polskim i filipińskim przedsiębiorcom, inwestorom oraz instytucjom, a także firmom, które chcą prowadzić działalność na obu rynkach.")
A['how.title']=("How we help","Jak pomagamy"); A['how.items.0']=("Networking","Networking"); A['how.items.1']=("Trade facilitation","Ułatwianie handlu"); A['how.items.2']=("Promotion of Polish products","Promocja polskich produktów"); A['how.items.3']=("Cooperation with local partners","Współpraca z lokalnymi partnerami")
A['explore']=("Explore more about PCCP","Dowiedz się więcej o PCCP")
A['mv.title']=("Mission and Vision","Misja i wizja"); A['mv.lede']=("What the chamber exists to do, and where it is headed.","Po co istnieje izba i dokąd zmierza."); A['mv.mission']=("Our mission","Nasza misja"); A['mv.vision']=("Our vision","Nasza wizja")
A['mv.source']=("Mission statements as published on PCCP's website.","Treść misji zgodna z opublikowaną na stronie PCCP.")
A['goals.title']=("Goals and Objectives","Cele i zadania"); A['goals.lede']=("What PCCP works to achieve, as published by the chamber.","Co PCCP dąży osiągnąć, zgodnie z informacjami opublikowanymi przez izbę.")
A['history.title']=("History and Milestones","Historia i kamienie milowe"); A['history.lede']=("Dated activities of the chamber, drawn from news that PCCP has published.","Datowane działania izby, oparte na aktualnościach opublikowanych przez PCCP.")
A['history.note']=("This is not yet a full institutional history. PCCP will add one when it is supplied.","To nie jest jeszcze pełna historia instytucji. PCCP uzupełni ją, gdy zostanie dostarczona."); A['history.read']=("Read the article","Czytaj artykuł")
A['leadership.title']=("Leadership","Zarząd"); A['leadership.lede']=("Together with an advisory board and founding members, PCCP builds bridges between the two countries' business communities.","Wraz z radą doradczą i członkami założycielami, PCCP buduje mosty między społecznościami biznesowymi obu krajów.")
A['leadership.noBio']=("Biographies will be added when supplied by PCCP.","Biogramy zostaną dodane po dostarczeniu przez PCCP.")
# MEMBERSHIP
M={}
M['title']=("Membership","Członkostwo"); M['lede']=("Join a growing community of professionals and businesses committed to building stronger Polish-Philippine relations.","Dołącz do rosnącej społeczności profesjonalistów i przedsiębiorstw zaangażowanych w budowanie silniejszych relacji polsko-filipińskich.")
M['why.title']=("Why your company should join.","Dlaczego Twoja firma powinna dołączyć."); M['why.body']=("Membership gives your company a place in PCCP's network: business connections, institutional relationships, and a part in the chamber's activities, all focused on cooperation between Poland and the Philippines.","Członkostwo daje Twojej firmie miejsce w sieci PCCP: kontakty biznesowe, relacje z instytucjami i udział w działaniach izby, skoncentrowanych na współpracy między Polską a Filipinami.")
M['cat.title']=("One fee, three ways to join.","Jedna składka, trzy formy członkostwa."); M['cat.eligibilityNote']=("Eligibility rules for each type of membership are being confirmed with PCCP.","Zasady przyjęcia dla każdej formy członkostwa są uzgadniane z PCCP."); M['cat.lede']=("Every membership carries the same fee. Choose the one that describes you when you apply.","Każde członkostwo ma tę samą składkę. Wybierz tę formę, która Cię opisuje, składając wniosek.")
M['cat.description']=("Description","Opis"); M['cat.eligibility']=("Eligibility","Zasady przyjęcia"); M['cat.benefits']=("Benefits","Korzyści"); M['cat.fee']=("Fee","Opłata")
M['cat.apply']=("Apply for membership","Złóż wniosek o członkostwo"); M['cat.pending']=("Details of membership are being confirmed with PCCP.","Szczegóły członkostwa są ustalane z PCCP.")
M['benefits.title']=("What membership gives your company.","Co członkostwo daje Twojej firmie."); M['benefits.note']=("As published by PCCP. The final terms of membership are being confirmed.","Zgodnie z informacjami PCCP. Ostateczne zasady członkostwa są w trakcie ustalania.")
M['steps.title']=("Joining takes three steps.","Dołączenie to trzy kroki.")
M['steps.items.0.title']=("Apply online","Złóż wniosek online"); M['steps.items.0.body']=("Choose your membership, introduce yourself, and tell the Chamber why you want to join.","Wybierz członkostwo, przedstaw się i napisz, dlaczego chcesz dołączyć do Izby.")
M['steps.items.1.title']=("Pay the membership fee","Opłać składkę"); M['steps.items.1.body']=("Transfer the fee to the Chamber's bank account with the reference you receive.","Przelej składkę na konto Izby, podając otrzymany numer referencyjny.")
M['steps.items.2.title']=("The Board reviews","Zarząd rozpatruje wniosek"); M['steps.items.2.body']=("The Board of the Chamber reviews your application in accordance with the Statutes, and the PCCP team contacts you.","Zarząd Izby rozpatruje wniosek zgodnie ze Statutem, a zespół PCCP kontaktuje się z Tobą.")
M['cta.title']=("Ready to take part?","Chcesz wziąć udział?"); M['cta.body']=("Write to PCCP and tell the team about your company.","Napisz do PCCP i przedstaw swoją firmę.")
M['apply.title']=("How to Apply","Jak złożyć wniosek"); M['apply.lede']=("Applications are handled by the PCCP team directly. There is no form on this website.","Wnioski obsługuje bezpośrednio zespół PCCP. Na tej stronie nie ma formularza.")
M['apply.step1']=("Choose a category","Wybierz kategorię"); M['apply.step1b']=("Select the category that fits you. This only prepares your email.","Wybierz odpowiednią kategorię. To tylko przygotuje Twoją wiadomość e-mail.")
M['apply.step2']=("Send an email to PCCP","Wyślij wiadomość do PCCP"); M['apply.step2b']=("The button opens your email app with the subject already filled in. Tell PCCP who you are and what you hope to take part in.","Przycisk otwiera Twoją aplikację pocztową z wypełnionym tematem. Napisz, kim jesteś i w czym chcesz uczestniczyć.")
M['apply.step3']=("Or use PCCP's online form","Albo skorzystaj z formularza online PCCP"); M['apply.step3b']=("PCCP also accepts applications through its own Google Form. It opens in a new tab and is run by PCCP, not by this website.","PCCP przyjmuje też wnioski przez własny formularz Google. Otwiera się w nowej karcie i jest prowadzony przez PCCP, a nie przez tę stronę.")
M['apply.formCta']=("Open PCCP's online form","Otwórz formularz online PCCP"); M['apply.emailCta']=("Email your application","Wyślij wniosek e-mailem"); M['apply.noEmail']=("Contact details are being confirmed.","Dane kontaktowe są w trakcie potwierdzania.")
M['apply.privacy']=("See how personal data is handled in our Privacy Policy.","Zobacz, jak przetwarzamy dane osobowe, w Polityce prywatności.")
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'form_copy.py'),encoding='utf-8').read()); M.update(FC)
M['apply.title']=("Apply for Membership","Złóż wniosek o członkostwo")
M['apply.lede']=("Apply online in four short steps, then pay the membership fee by bank transfer. The Board of the Chamber reviews every application in accordance with the Statutes.","Złóż wniosek online w czterech krótkich krokach, a następnie opłać składkę przelewem. Zarząd Izby rozpatruje każdy wniosek zgodnie ze Statutem.")
M['apply.category']=("Category","Kategoria"); M['apply.mailBody']=("Hello PCCP team,\n\nI would like to apply for corporate membership on behalf of my company.\n\nName:\nCompany or organization:\nCountry:\n","Dzień dobry,\n\nChcę złożyć wniosek o członkostwo korporacyjne w imieniu mojej firmy.\n\nImię i nazwisko:\nFirma lub organizacja:\nKraj:\n")
# TRADE
T={}
T['title']=("Trade and Investment","Handel i inwestycje"); T['lede']=("PCCP supports business between Poland and the Philippines. These pages will carry verified guidance as PCCP supplies it.","PCCP wspiera biznes między Polską a Filipinami. Te strony będą zawierać zweryfikowane wskazówki, gdy PCCP je dostarczy.")
T['intro.poland-philippines-cooperation']=("PCCP works to strengthen economic, cultural, and social cooperation between Poland and the Philippines, together with public institutions including the Polish Embassy and the Polish Investment and Trade Agency (PAIH).","PCCP działa na rzecz wzmacniania współpracy gospodarczej, kulturalnej i społecznej między Polską a Filipinami, wspólnie z instytucjami publicznymi, w tym Ambasadą RP i Polską Agencją Inwestycji i Handlu (PAIH).")
T['intro.doing-business-in-the-philippines']=("PCCP supports Polish businesses entering the Philippine market.","PCCP wspiera polskie firmy wchodzące na rynek filipiński.")
T['intro.doing-business-in-poland']=("PCCP supports Filipino companies seeking partnerships in Poland, and looks toward the European Union.","PCCP wspiera filipińskie przedsiębiorstwa poszukujące partnerów w Polsce i patrzy w kierunku Unii Europejskiej.")
T['intro.investment-opportunities']=("PCCP facilitates meetings, B2B contacts, and investment missions between companies, investors, and public institutions.","PCCP ułatwia spotkania, kontakty B2B i misje inwestycyjne między firmami, inwestorami i instytucjami publicznymi.")
T['intro.networking-partnerships']=("PCCP facilitates networking and B2B meetings between Polish and Filipino companies and institutions.","PCCP ułatwia networking i spotkania B2B między polskimi i filipińskimi firmami oraz instytucjami.")
T['body.pending']=("Detailed guidance for this page is being prepared with PCCP. It will be published only once it has been verified.","Szczegółowe wskazówki dla tej strony są przygotowywane wraz z PCCP. Zostaną opublikowane dopiero po weryfikacji.")
T['related.title']=("Related activity from PCCP","Powiązane działania PCCP"); T['related.empty']=("No related activity has been published yet.","Nie opublikowano jeszcze powiązanych działań.")
T['help.title']=("Questions about this topic?","Pytania w tym temacie?"); T['help.body']=("Write to the chamber and describe what you are looking for.","Napisz do izby i opisz, czego szukasz.")
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'trade_copy.py'),encoding='utf-8').read()); T.update(TC)
# EVENTS / NEWS
E={}
E['title']=("Events and Activities","Wydarzenia i działania"); E['lede']=("Business events, delegations, and community gatherings of the chamber.","Wydarzenia biznesowe, delegacje i spotkania społeczności izby.")
E['upcoming']=("Upcoming","Nadchodzące"); E['past']=("Past events and activities","Minione wydarzenia i działania"); E['upcomingEmpty']=("No upcoming events have been announced yet.","Nie ogłoszono jeszcze nadchodzących wydarzeń.")
E['filter.label']=("Filter by type","Filtruj według typu"); E['filter.all']=("All","Wszystkie"); E['filter.delegation']=("Delegations","Delegacje"); E['filter.conference']=("Conferences","Konferencje"); E['filter.networking']=("Networking events","Spotkania networkingowe"); E['filter.business_forum']=("Business forums","Fora biznesowe"); E['filter.other']=("Community and cultural","Społeczność i kultura")
E['noMatches']=("No items match this filter.","Brak pozycji spełniających ten filtr."); E['photos']=("{{count}} photographs","Liczba zdjęć: {{count}}")
N={}
N['title']=("News and Announcements","Aktualności i ogłoszenia"); N['lede']=("Updates from the Polish Chamber of Commerce in the Philippines.","Informacje od Polskiej Izby Handlowej na Filipinach.")
N['featured']=("Featured","Wyróżnione"); N['search.label']=("Search news","Szukaj w aktualnościach"); N['search.placeholder']=("Search by keyword","Szukaj po słowie kluczowym")
N['filter.label']=("Filter by category","Filtruj według kategorii"); N['filter.all']=("All","Wszystkie")
for k,en,pl in [('news','News','Aktualności'),('announcements','Announcements','Ogłoszenia'),('business','Business','Biznes'),('trade_investment','Trade & Investment','Handel i inwestycje'),('events','Events','Wydarzenia'),('delegations','Delegations','Delegacje'),('institutional','Institutional Updates','Aktualizacje instytucjonalne')]:
    N['category.'+k]=(en,pl)
N['empty']=("No announcements have been published yet.","Nie opublikowano jeszcze żadnych ogłoszeń."); N['noResults']=("No articles match your search.","Brak artykułów pasujących do wyszukiwania.")
N['results']=("{{count}} article","{{count}} artykuł")  # plural handled below
N['listHeading']=("Articles","Artykuły")
N['page']=("Page {{page}} of {{total}}","Strona {{page}} z {{total}}"); N['pagination']=("Pagination","Paginacja")
N['article.gallery']=("Photographs","Zdjęcia"); N['article.share']=("Published by PCCP","Opublikowane przez PCCP"); N['article.more']=("More from PCCP","Więcej od PCCP"); N['article.back']=("All news","Wszystkie aktualności")
N['article.eventDate']=("Event date","Data wydarzenia"); N['article.location']=("Location","Miejsce"); N['article.published']=("Published","Data publikacji")
# CONTACT
K={}
K['title']=("Let's Connect.","Skontaktujmy się."); K['lede']=("Write to the chamber about business opportunities, partnerships, membership, or trade between Poland and the Philippines.","Napisz do izby w sprawie możliwości biznesowych, partnerstw, członkostwa lub handlu między Polską a Filipinami.")
K['email.cta']=("Email PCCP","Napisz do PCCP"); K['other']=("Other ways to reach PCCP","Inne sposoby kontaktu"); K['noChannel']=("Contact details are being confirmed.","Dane kontaktowe są w trakcie potwierdzania.")
K['mail.body']=("Hello PCCP team,\n\n","Dzień dobry,\n\n"); K['legal']=("Organization","Organizacja"); K['visit']=("Visit","Odwiedź")
K['noForm']=("Email is the fastest way to reach the chamber. To join PCCP, use the online membership application.","Poczta elektroniczna to najszybszy sposób kontaktu z Izbą. Aby dołączyć do PCCP, skorzystaj z internetowego wniosku o członkostwo.")
c['en']['time']['ahead_one']="Manila is {{count}} hour ahead of Warsaw"; c['en']['time']['ahead_other']="Manila is {{count}} hours ahead of Warsaw"
c['pl']['time']['ahead_one']="Manila wyprzedza Warszawę o {{count}} godzinę"; c['pl']['time']['ahead_few']="Manila wyprzedza Warszawę o {{count}} godziny"; c['pl']['time']['ahead_many']="Manila wyprzedza Warszawę o {{count}} godzin"; c['pl']['time']['ahead_other']="Manila wyprzedza Warszawę o {{count}} godziny"
return_data={'common':c,'seo':build(P),'home':build(H),'about':build(A),'membership':build(M),'trade':build(T),'events':build(E),'news':build(N),'contact':build(K)}
# Polish plural forms for result counts
nb=return_data['news']
nb['en']['results_one']="{{count}} article"; nb['en']['results_other']="{{count}} articles"; nb['en'].pop('results',None)
nb['pl']['results_one']="{{count}} artykuł"; nb['pl']['results_few']="{{count}} artykuły"; nb['pl']['results_many']="{{count}} artykułów"; nb['pl']['results_other']="{{count}} artykułu"; nb['pl'].pop('results',None)
ev=return_data['events']
ev['en']['photos_one']="{{count}} photograph"; ev['en']['photos_other']="{{count}} photographs"; ev['en'].pop('photos',None)
ev['pl']['photos_one']="{{count}} zdjęcie"; ev['pl']['photos_few']="{{count}} zdjęcia"; ev['pl']['photos_many']="{{count}} zdjęć"; ev['pl']['photos_other']="{{count}} zdjęcia"; ev['pl'].pop('photos',None)
for ns,tr in return_data.items():
    for loc in ('en','pl'):
        os.makedirs(f'{R}/{loc}',exist_ok=True)
        s=json.dumps(tr[loc],ensure_ascii=False,indent=2)
        assert not re.search('[\u2013\u2014]',s),(ns,loc)
        open(f'{R}/{loc}/{ns}.json','w').write(s+"\n")
print(list(return_data))
