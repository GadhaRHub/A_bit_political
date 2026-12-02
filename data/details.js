// Notable events per party and election year, shown from the marker menu.
// Each event covers the election itself or the Lok Sabha term that followed it.
// Written from the Wikipedia page named in `src` (https://en.wikipedia.org/wiki/<src>).
// Edit, add or remove freely. A year with no entry shows "No events recorded yet".
//
// Shape: window.ELECTION_DETAILS[party][year] = { events: [{ text, src }] }
(function () {
  const CPI = "Communist Party of India";
  const CPIM = "Communist Party of India (Marxist)";
  const CPIM_HIST = "Electoral history of the Communist Party of India (Marxist)";
  const ge = (y) => `${y} Indian general election`;

  window.ELECTION_DETAILS = {
    "CPI": {
      1951: { events: [
        { text: "The CPI became the leading opposition party in the first Lok Sabha, with the Indian National Congress in power.", src: CPI },
        { text: "The Telangana armed struggle against the Nizam of Hyderabad was crushed and the party abandoned the policy of armed struggle. At the 1951 party congress, its main slogan changed from People's Democracy to National Democracy.", src: CPI },
      ] },
      1957: { events: [
        { text: "The CPI emerged as the largest opposition party in the Lok Sabha, although the Congress received nearly five times as many votes.", src: ge(1957) },
        { text: "The CPI won the 1957 Kerala assembly election, the first time an opposition party won control of an Indian state. E. M. S. Namboodiripad became Chief Minister.", src: CPI },
      ] },
      1962: { events: [
        { text: "General Secretary Ajoy Ghosh died in 1962. As a compromise, S. A. Dange became party chairman and E. M. S. Namboodiripad general secretary.", src: CPIM },
        { text: "In April 1964, 32 National Council members walked out. Rival party congresses in Bombay and Calcutta later that year split the party, and the Calcutta group became the CPI(M).", src: CPIM },
      ] },
      1967: { events: [
        { text: "The CPI and CPI(M) fought the 1967 Kerala assembly election together in a seven-party United Front, which won 113 of 133 seats.", src: CPIM },
        { text: "After that government fell in October 1969, CPI leader C. Achutha Menon formed a coalition government in Kerala with outside support from the Congress.", src: CPIM },
        { text: "After the 1969 Congress split, Indira Gandhi's government stayed in power with support from parties including the CPI and CPI(M).", src: ge(1971) },
      ] },
      1971: { events: [
        { text: "From 1970 to 1977 the CPI was allied with the Congress, and supported it through the Emergency (1975–77).", src: CPI },
        { text: "In Kerala, the CPI–Congress United Front government under C. Achutha Menon governed throughout the Emergency.", src: CPI },
      ] },
      1977: { events: [
        { text: "In the post-Emergency election the CPI fell from 23 seats to 7. Indrajit Gupta suffered his only electoral defeat, which his biography attributes to the CPI's support for the Emergency.", src: "Indrajit Gupta" },
      ] },
      1980: { events: [
        { text: "The CPI contested as part of the Left Front, together with the CPI(M), RSP and Forward Bloc.", src: ge(1980) },
      ] },
      1984: { events: [
        { text: "The CPI opposed the Khalistan movement. In 1986 its Punjab leader and MLA Darshan Singh Canadian was assassinated by Sikh extremists; about 200 communist leaders were killed in Punjab.", src: CPI },
      ] },
      1989: { events: [
        { text: "V. P. Singh's National Front government was formed with outside support from the BJP and from communist parties led by the CPI(M).", src: ge(1989) },
        { text: "Indrajit Gupta became General Secretary of the CPI in 1990.", src: "Indrajit Gupta" },
      ] },
      1991: { events: [
        { text: "In September 1995 the CPI and CPI(M) regrouped with the Janata Dal and Telugu Desam Party to offer a combined alternative ahead of the 1996 election.", src: ge(1996) },
      ] },
      1996: { events: [
        { text: "The CPI joined the 13-party United Front government. Indrajit Gupta served as Union Home Minister from 1996 to 1998 under Prime Ministers H. D. Deve Gowda and I. K. Gujral.", src: "Indrajit Gupta" },
      ] },
      1999: { events: [
        { text: "A loose \"third front\" of left-wing, socialist and communist parties contested, more a grouping with shared views than a strong electoral alliance.", src: ge(1999) },
      ] },
      2004: { events: [
        { text: "The Left supported the Congress-led UPA government from outside, without joining it, on the basis of the Common Minimum Programme.", src: CPI },
        { text: "On 8 July 2008 the Left withdrew support over the India–US civil nuclear agreement. The government survived the confidence vote on 22 July 2008.", src: "United Progressive Alliance" },
      ] },
      2009: { events: [
        { text: "The CPI was part of the Third Front led by the CPI(M), challenging both the UPA and the NDA.", src: "Third Front (India)" },
      ] },
      2014: { events: [
        { text: "The CPI and CPI(M) could not agree on seats in Andhra Pradesh: the CPI supported creating Telangana, while the CPI(M) opposed bifurcation.", src: ge(2014) },
        { text: "The CPI was reduced to a single seat, its lowest tally.", src: "Electoral history of the Communist Party of India" },
      ] },
      2019: { events: [
        { text: "After the CPI fell to two MPs, the Election Commission asked why its national party status should not be revoked. The status was withdrawn on 10 April 2023.", src: CPI },
      ] },
      2024: { events: [
        { text: "The CPI contested for the first time without national party status, which it had held until 2023. Until 2022 it had been the only national party to contest every general election on the same symbol.", src: CPI },
        { text: "CPI leader D. Raja and CPI(M) leader Sitaram Yechury attended the opposition INDIA bloc's first joint rally, in Patna on 3 March 2024.", src: ge(2024) },
      ] },
    },

    "CPI(M)": {
      1967: { events: [
        { text: "The CPI(M) was formed at the Calcutta Congress (31 October – 7 November 1964), with P. Sundarayya as general secretary. This was its first general election: it fielded 59 candidates and won 19 seats.", src: CPIM },
        { text: "In the simultaneous state elections, CPI(M)-led United Fronts came to power in Kerala (E. M. S. Namboodiripad as Chief Minister) and West Bengal (Ajoy Mukherjee of the Bangla Congress as Chief Minister).", src: CPIM },
        { text: "The 1967 Naxalbari uprising, led by district leaders Charu Majumdar and Kanu Sanyal, broke away from the party and formed the CPI (Marxist–Leninist) in 1969.", src: CPIM },
        { text: "The West Bengal United Front government was dismissed by the central government in November 1967.", src: CPIM },
      ] },
      1971: { events: [
        { text: "The CPI(M) finished as the second-largest party and became the main opposition.", src: CPIM_HIST },
        { text: "It won 25 of 85 seats contested: 20 in West Bengal (including Somnath Chatterjee from Burdwan), 2 in Kerala (including A. K. Gopalan), 2 in Tripura and 1 in Andhra Pradesh.", src: CPIM },
        { text: "During the Emergency (1975–77) the CPI(M) was one of the main opponents of Indira Gandhi's rule; its trade union members faced mass arrests and many members went underground.", src: CPIM },
      ] },
      1977: { events: [
        { text: "After the Emergency, the CPI(M) backed the opposition coalition by not fielding candidates against the Janata Party. It won 17 seats in West Bengal, 3 in Maharashtra and 1 each in Odisha and Punjab.", src: CPIM },
        { text: "The Left Front won 230 of 290 seats in the 1977 West Bengal assembly election, and Jyoti Basu became Chief Minister. The Left Front then won seven consecutive state elections, ruling until 2011.", src: CPIM },
        { text: "The Left Front also won Tripura in 1977, with Nripen Chakraborty as the state's first CPI(M) Chief Minister.", src: CPIM },
      ] },
      1980: { events: [
        { text: "The CPI(M) won 37 seats, its best result up to then: 28 in West Bengal, 7 in Kerala and both seats in Tripura.", src: CPIM },
        { text: "The Left Democratic Front first came to power in Kerala in 1980 under E. K. Nayanar.", src: CPIM },
      ] },
      1989: { events: [
        { text: "V. P. Singh's National Front government was formed with outside support from the BJP and from communist parties led by the CPI(M), represented by L. K. Advani and Jyoti Basu respectively.", src: ge(1989) },
      ] },
      1991: { events: [
        { text: "The Left Front regained power in Tripura in 1993 with Dasarath Deb as Chief Minister, the start of five consecutive wins up to 2013.", src: CPIM },
        { text: "In September 1995 the CPI(M) and CPI regrouped with the Janata Dal and Telugu Desam Party to offer a combined alternative ahead of the 1996 election.", src: ge(1996) },
      ] },
      1996: { events: [
        { text: "Jyoti Basu was approached to lead the new coalition as Prime Minister, but the party politburo refused to endorse it, a decision Basu later called a \"historic blunder\".", src: ge(1996) },
        { text: "With the CPI(M)'s approval, H. D. Deve Gowda headed the United Front government, which the CPI(M) supported from outside.", src: "United Front (India, 1996)" },
      ] },
      1998: { events: [
        { text: "Manik Sarkar became Chief Minister of Tripura in 1998 and held the post for 20 years.", src: CPIM },
      ] },
      1999: { events: [
        { text: "A loose \"third front\" of left-wing, socialist and communist parties contested, more a grouping with shared views than a strong electoral alliance.", src: ge(1999) },
      ] },
      2004: { events: [
        { text: "The CPI(M) won 43 seats, its best ever result. The 59-member Left bloc supported the Congress-led UPA government from outside; its Common Minimum Programme was drawn up in consultation with Jyoti Basu and Harkishan Singh Surjeet.", src: "United Progressive Alliance" },
        { text: "Somnath Chatterjee of the CPI(M) was Speaker of the Lok Sabha from 2004 to 2009.", src: "Somnath Chatterjee" },
        { text: "On 8 July 2008 CPI(M) General Secretary Prakash Karat announced that the Left was withdrawing support over the India–US nuclear deal. The government survived the confidence vote.", src: CPI },
        { text: "The party listed Somnath Chatterjee among the MPs withdrawing support despite his non-partisan role as Speaker. After the vote, on 23 July 2008, it expelled him for violating party discipline.", src: "Somnath Chatterjee" },
      ] },
      2009: { events: [
        { text: "The CPI(M) led the formation of a Third Front of mainly regional parties, making the election a three-way contest with the UPA and NDA. After the result it said it was ready to sit in opposition.", src: ge(2009) },
        { text: "After the Singur and Nandigram land acquisition conflicts, the Left Front lost the 2011 West Bengal assembly election, ending 34 years of rule.", src: CPIM },
      ] },
      2014: { events: [
        { text: "The CPI(M) campaigned with the slogan \"Reject Congress, Defeat BJP\". It won 9 seats plus 2 supported independents. Its vote share fell from 5.33% in 2009, and its West Bengal seats from nine to two.", src: CPIM },
        { text: "The CPI(M) and CPI could not agree on seats in Andhra Pradesh: the CPI(M) opposed creating Telangana, while the CPI supported it.", src: ge(2014) },
        { text: "The LDF won the 2016 Kerala assembly election, and Pinarayi Vijayan became Chief Minister.", src: CPIM },
      ] },
      2019: { events: [
        { text: "The CPI(M) contested on its own in its strongholds of West Bengal, Tripura and Kerala, against both the NDA and UPA. It won 3 of 69 seats: 1 in Kerala and 2 in Tamil Nadu as part of the DMK-led alliance.", src: CPIM },
        { text: "In 2021 the LDF became the first Kerala government re-elected in 40 years. In West Bengal, the Left Front won no assembly seats.", src: CPIM },
      ] },
      2024: { events: [
        { text: "The CPI(M) won 4 of 52 seats contested: 1 in Kerala, 1 in Rajasthan and 2 in Tamil Nadu under the DMK-led coalition.", src: CPIM },
        { text: "The CPI(M) was one of six recognised national parties in the election. Its leader Sitaram Yechury attended the opposition INDIA bloc's first joint rally, in Patna on 3 March 2024.", src: ge(2024) },
      ] },
    },
  };
})();
