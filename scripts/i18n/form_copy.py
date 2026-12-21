# Membership application form copy (membership namespace, key form.*). Wording follows PCCP's Google Form.
FC = {}
def _f(k, en, pl): FC['form.' + k] = (en, pl)

_f('title', "Apply for membership", "Złóż wniosek o członkostwo")
_f('intro', "Thank you for your interest in joining the Polish Chamber of Commerce in the Philippines. The Chamber promotes and strengthens economic, trade, and investment ties between Poland and the Philippines. As a member, you become part of a network of entrepreneurs and professionals committed to building long-term business relations.",
   "Dziękujemy za zainteresowanie członkostwem w Polskiej Izbie Handlowej na Filipinach. Izba wspiera i rozwija powiązania gospodarcze, handlowe i inwestycyjne między Polską a Filipinami. Jako członek dołączasz do sieci przedsiębiorców i profesjonalistów, którzy budują długofalowe relacje biznesowe.")
_f('confidential', "All information is treated as confidential. After receiving your application, the Board of the Chamber reviews it in accordance with the Statutes.",
   "Wszystkie informacje są traktowane jako poufne. Po otrzymaniu wniosku Zarząd Izby rozpatruje go zgodnie ze Statutem.")
_f('required', "Fields marked with an asterisk are required.", "Pola oznaczone gwiazdką są wymagane.")
_f('optional', "Optional", "Opcjonalnie")
_f('stepOf', "Step {{n}} of {{total}}", "Krok {{n}} z {{total}}")
_f('steps.0', "Membership and company", "Członkostwo i firma")
_f('steps.1', "Representative and motivation", "Przedstawiciel i motywacja")
_f('steps.2', "Fees and declaration", "Składki i oświadczenie")

_f('fee.label', "Membership fee", "Składka członkowska")
_f('fee.amount', "PHP 30,000", "30 000 PHP")
_f('fee.note', "There is one type of membership. Payment details are sent after the Board has approved your application.",
   "Istnieje jeden rodzaj członkostwa. Dane do płatności przekażemy po zatwierdzeniu wniosku przez Zarząd.")

_f('applicant.legend', "You and your company", "Ty i Twoja firma")
_f('fields.fullName', "Full name", "Imię i nazwisko")
_f('fields.email', "Email address", "Adres e-mail")
_f('fields.organization', "Organization or company name", "Nazwa organizacji lub firmy")
_f('fields.phone', "Business phone", "Telefon służbowy")
_f('fields.registrationNumber', "Registration number", "Numer rejestrowy")
_f('hints.registrationNumber', "For example, your SEC registration number.", "Na przykład numer rejestracji SEC.")
_f('fields.tin', "Tax Identification Number (TIN)", "Numer identyfikacji podatkowej (TIN)")
_f('fields.industry', "Industry or sector", "Branża lub sektor")
_f('fields.address', "Business address", "Adres firmy")
_f('fields.website', "Website", "Strona internetowa")

_f('rep.legend', "Company representative", "Przedstawiciel firmy")
_f('rep.hint', "The main contact person. Complete this only if you are applying on behalf of a company or organization.",
   "Główna osoba kontaktowa. Wypełnij tylko, jeśli składasz wniosek w imieniu firmy lub organizacji.")
_f('fields.repName', "Full name", "Imię i nazwisko")
_f('fields.repPosition', "Position", "Stanowisko")
_f('fields.repEmail', "Email address", "Adres e-mail")
_f('fields.repPhone', "Phone number", "Numer telefonu")

_f('why.legend', "Why you are applying", "Dlaczego składasz wniosek")
_f('fields.connection', "What is your connection to Polish and Philippine trade, investment, or economic cooperation?",
   "Jaki jest Twój związek z polsko-filipińskim handlem, inwestycjami lub współpracą gospodarczą?")
_f('fields.expectations', "What do you expect from PCCP membership?", "Czego oczekujesz od członkostwa w PCCP?")
_f('hints.expectations', "For example networking, access to market information, or support in entering the market.",
   "Na przykład nawiązywania kontaktów, dostępu do informacji rynkowych lub wsparcia w wejściu na rynek.")
_f('fields.contribution', "How can you contribute to the Chamber and its mission?", "Jak możesz przyczynić się do rozwoju Izby i jej misji?")
_f('hints.contribution', "For example expertise, your network, or organizing events.", "Na przykład wiedzą ekspercką, swoją siecią kontaktów lub organizacją wydarzeń.")

_f('fees.legend', "Membership fees", "Składki członkowskie")
_f('fees.body', "The membership fee is PHP 30,000. Payment details will be provided after the Board has approved your application.",
   "Składka członkowska wynosi 30 000 PHP. Dane do płatności przekażemy po zatwierdzeniu wniosku przez Zarząd.")
_f('fields.feesCommitment', "I commit to paying the membership fees on time in accordance with the Statutes of the Chamber.",
   "Zobowiązuję się do terminowego opłacania składek członkowskich zgodnie ze Statutem Izby.")
_f('declare.legend', "Declaration and consent", "Oświadczenie i zgoda")
_f('fields.declaration', "I declare that all information provided in this form is true and complete.",
   "Oświadczam, że wszystkie informacje podane w formularzu są prawdziwe i kompletne.")
_f('fields.privacyConsent', "I agree that PCCP processes the information in this form to review my application, as described in the",
   "Wyrażam zgodę na przetwarzanie przez PCCP informacji z tego formularza w celu rozpatrzenia mojego wniosku, zgodnie z")
_f('privacyLink', "Privacy Policy", "Polityką prywatności")
_f("summary", "You are applying for membership on behalf of {{org}}", "Składasz wniosek o członkostwo w imieniu: {{org}}")
_f('summaryEdit', "Change", "Zmień")

_f('next', "Continue", "Dalej")
_f('back', "Back", "Wstecz")
_f('submit', "Submit application", "Wyślij wniosek")
_f('sending', "Sending your application", "Wysyłanie wniosku")

_f('errors.required', "Please fill this in.", "Uzupełnij to pole.")
_f('errors.requiredCheck', "Please confirm this to continue.", "Potwierdź, aby kontynuować.")
_f('errors.email', "Enter an email address like name@company.com.", "Wpisz adres e-mail, np. imie@firma.com.")
_f('errors.phone', "Enter a phone number using digits, spaces and an optional +.", "Wpisz numer telefonu, używając cyfr, spacji i opcjonalnie znaku +.")
_f('errors.url', "Enter a website address like company.com.", "Wpisz adres strony, np. firma.com.")
_f('errors.tooLong', "This is too long. Please shorten it.", "Ten tekst jest za długi. Skróć go.")
_f('errors.summary_one', "Please correct 1 field below.", "Popraw 1 pole poniżej.")
_f('errors.summary_few', "Please correct {{count}} fields below.", "Popraw {{count}} pola poniżej.")
_f('errors.summary_many', "Please correct {{count}} fields below.", "Popraw {{count}} pól poniżej.")
_f('errors.summary_other', "Please correct {{count}} fields below.", "Popraw {{count}} pól poniżej.")
_f('errors.rateLimited', "We received several applications from your connection in the last hour. Please try again later, or email your application to PCCP.",
   "W ciągu ostatniej godziny otrzymaliśmy kilka wniosków z Twojego połączenia. Spróbuj ponownie później lub wyślij wniosek e-mailem do PCCP.")
_f('errors.unavailable', "Your application could not be sent right now. Your answers are still here: please try again in a few minutes, or email your application to PCCP.",
   "Nie udało się teraz wysłać wniosku. Twoje odpowiedzi są zachowane: spróbuj ponownie za kilka minut lub wyślij wniosek e-mailem do PCCP.")
_f('errors.network', "We could not reach the server. Check your connection and try again. Your answers are still here.",
   "Nie udało się połączyć z serwerem. Sprawdź połączenie i spróbuj ponownie. Twoje odpowiedzi są zachowane.")
_f('errors.validation', "Some answers need attention. Please check the steps again.", "Niektóre odpowiedzi wymagają poprawy. Sprawdź ponownie kolejne kroki.")

_f('success.title', "Thank you. Your application has been sent.", "Dziękujemy. Twój wniosek został wysłany.")
_f('success.body', "The Board of the Chamber will review it in accordance with the Statutes, and the PCCP team will contact you by email.",
   "Zarząd Izby rozpatrzy go zgodnie ze Statutem, a zespół PCCP skontaktuje się z Tobą e-mailem.")
_f('success.ref', "Your reference", "Numer referencyjny")
_f('success.back', "Back to membership", "Wróć do członkostwa")

_f('alt.title', "Prefer email?", "Wolisz e-mail?")
_f('alt.body', "You can also send your application to PCCP by email.", "Możesz też wysłać wniosek do PCCP e-mailem.")
