export type LifeStory = {
  id: string
  date: string
  displayDate: string
  kind: 'photo' | 'video' | 'external-video'
  source: 'Instagram' | 'Facebook' | 'LinkedIn'
  sourceUrl: string
  image?: string
  imageAlt?: string
  video?: string
  attachments?: { image: string; alt: string }[]
  title: { en: string; vi: string }
  summary: { en: string; vi: string }
}

/** Owner-selected posts for publication here. Dates are original post dates; Facebook audiences are unchanged. */
export const lifeStories: LifeStory[] = [
  {
    id: 'camera-on',
    date: '2026-10-03',
    displayDate: '03 OCT 2026',
    kind: 'video',
    source: 'Facebook',
    sourceUrl: 'https://www.facebook.com/stories/2285337778144852/UzpfSVNDOjEwODA0NTQwMjQ4ODI2MTU=?view_single=false',
    image: '/images/life/facebook-camera-2026.jpg',
    imageAlt: 'Duy speaking to camera at his desk',
    video: '/videos/life/facebook-camera-2026.mp4',
    title: { en: 'Camera on, one take', vi: 'Bật máy quay, nói một lần' },
    summary: {
      en: 'A small experiment in talking to the camera, shared as a public Facebook Story.',
      vi: 'Một lần thử nói chuyện trước máy quay, chia sẻ bằng một Story Facebook công khai.',
    },
  },
{
  "id": "scenery-2026-08-23",
  "date": "2026-08-23",
  "displayDate": "2026-08-23",
  "kind": "video",
  "source": "Instagram",
  "sourceUrl": "https://www.instagram.com/leduy.py/",
  "image": "/images/life/archive/instagram-2026-08-23-blue-sky-cover.jpg",
  "imageAlt": "A little blue overhead",
  "video": "/videos/life/archive/instagram-2026-08-23-blue-sky.mp4",
  "title": {
    "en": "A little blue overhead",
    "vi": "Cột đèn và trời xanh"
  },
  "summary": {
    "en": "A scenery story from my daily archive, kept here with its original sound.",
    "vi": "Một story cảnh từ những ngày thường, lưu tại đây cùng âm thanh gốc."
  }
},
{
  "id": "scenery-2026-08-18",
  "date": "2026-08-18",
  "displayDate": "2026-08-18",
  "kind": "video",
  "source": "Instagram",
  "sourceUrl": "https://www.instagram.com/leduy.py/",
  "image": "/images/life/archive/instagram-2026-08-18-bridge-sky-cover.jpg",
  "imageAlt": "Bridge lines and blue sky",
  "video": "/videos/life/archive/instagram-2026-08-18-bridge-sky.mp4",
  "title": {
    "en": "Bridge lines and blue sky",
    "vi": "Cầu, dây văng và trời xanh"
  },
  "summary": {
    "en": "A scenery story from my daily archive, kept here with its original sound.",
    "vi": "Một story cảnh từ những ngày thường, lưu tại đây cùng âm thanh gốc."
  }
},
{
  "id": "scenery-2026-08-07",
  "date": "2026-08-07",
  "displayDate": "2026-08-07",
  "kind": "video",
  "source": "Instagram",
  "sourceUrl": "https://www.instagram.com/leduy.py/",
  "image": "/images/life/archive/instagram-2026-08-07-city-bridge-cover.jpg",
  "imageAlt": "City lights, four frames",
  "video": "/videos/life/archive/instagram-2026-08-07-city-bridge.mp4",
  "title": {
    "en": "City lights, four frames",
    "vi": "Ghép cảnh thành phố và cầu về đêm"
  },
  "summary": {
    "en": "A scenery story from my daily archive, kept here with its original sound.",
    "vi": "Một story cảnh từ những ngày thường, lưu tại đây cùng âm thanh gốc."
  }
},
{
  "id": "laptop-side-2023",
  "date": "2023-12-21",
  "displayDate": "21 DEC 2023",
  "kind": "video",
  "source": "Instagram",
  "sourceUrl": "https://www.instagram.com/stories/archive/18039501280627830/",
  "image": "/images/life/archive/instagram-2023-12-21-laptop-side-cover.jpg",
  "imageAlt": "Duy in a black shirt using a laptop, photographed in side profile",
  "video": "/videos/life/archive/instagram-2023-12-21-laptop-side.mp4",
  "title": {
    "en": "A moment at the keyboard",
    "vi": "Một khoảnh khắc bên bàn phím"
  },
  "summary": {
    "en": "A side-profile moment at the laptop, shared as a story on 21 December 2023. Selected from my archive, outside the pinned highlights. This matching Instagram copy keeps the original story sound.",
    "vi": "Một góc ngang khi đang dùng laptop, chia sẻ bằng story ngày 21/12/2023. Khoảnh khắc được chọn từ archive, ngoài highlight. Bản lưu chéo từ Instagram giữ âm thanh story gốc."
  }
},
  {
    id: 'hello-hust', date: '2023-10-29', displayDate: '29 OCT 2023', kind: 'photo', source: 'Facebook',
    sourceUrl: 'https://www.facebook.com/photo.php?fbid=1892719761129975',
    image: '/images/life/facebook-hello-hust-2023.jpg', imageAlt: 'Michael standing beside the I love BK sign at Hanoi University of Science and Technology',
    title: {en:'Hello, HUST',vi:'Xin chào HUST'},
    summary: {en:'A photo at Bách Khoa during my hackathon weekend, posted with the playful caption “Hello HUST, I’m a first-year student.” A memory of the visit, not a claim that I studied there.',vi:'Một tấm ảnh ở Bách Khoa trong cuối tuần hackathon, đăng với câu chú thích vui: “Xin chào HUST, tớ là sinh ziên năm nhất.” Một kỷ niệm chuyến đi.'},
  },
  {
    id: 'soict-hackathon',
    date: '2023-10-29',
    displayDate: '28–29 OCT 2023',
    kind: 'photo', source: 'LinkedIn',
    sourceUrl: 'https://www.linkedin.com/in/leduy-it/overlay/Honor/490253241/treasury/',
    image: '/images/life/linkedin-soict-finalists-2023.jpeg',
    imageAlt: 'Finalists at the SoICT Hackathon 2023 closing event, shared in Duy’s LinkedIn award gallery',
    attachments: [{ image: '/images/life/linkedin-soict-certificate-2023.jpeg', alt: 'SoICT Hackathon 2023 certificate awarded to Le Van Duy' }],
    title: { en: 'A hackathon weekend', vi: 'Một cuối tuần hackathon' },
    summary: {
      en: 'The closing photo and my certificate from SoICT Hackathon 2023. Third prize in the Naver Vietnamese Handwritten Recognition track. Group photo: SoICT, HUST; saved from my LinkedIn award gallery.',
      vi: 'Ảnh chung kết và chứng nhận SoICT Hackathon 2023. Giải ba track nhận dạng chữ viết tay tiếng Việt của Naver. Ảnh tập thể: SoICT, HUST; lưu từ mục giải thưởng trên LinkedIn của mình.',
    },
  },
  {
    id:'laptop-semester',date:'2023-06-30',displayDate:'30 JUN 2023',kind:'photo',source:'Facebook',
    sourceUrl:'https://www.facebook.com/photo.php?fbid=1823820731353212',image:'/images/life/facebook-laptop-2023.jpg',
    imageAlt:'Michael in a black shirt working at a MacBook, in a black-and-white portrait',
    title:{en:'The end of a semester',vi:'Những ngày cuối học kỳ'},
    summary:{en:'A black-and-white portrait at the laptop, posted as the semester was coming to an end. A new avatar and an ordinary working day.',vi:'Một tấm ảnh đen trắng bên laptop, đăng khi học kỳ sắp kết thúc. Đổi avatar, lưu lại một ngày làm việc bình thường.'},
  },
  {
    id: 'desk-evening',
    date: '2022-07-03',
    displayDate: '03 JUL 2022',
    kind: 'photo',
    source: 'Instagram',
    sourceUrl: 'https://www.instagram.com/leduy.py/p/CfitLXsBf-squnJWUGUzAvc5JYYBjc1TjMXkDc0/',
    image: '/images/life/instagram-desk-2022.jpg',
    imageAlt: 'Duy’s desk with a laptop, notebook, and candle',
    title: { en: 'An evening at the desk', vi: 'Một buổi tối bên bàn làm việc' },
    summary: {
      en: 'A laptop, notes, and a candle. An ordinary evening worth keeping.',
      vi: 'Laptop, sổ tay và một ngọn nến. Một buổi tối bình thường đáng để lưu lại.',
    },
  },
  {
    id: 'leaf-portrait',
    date: '2021-03-22',
    displayDate: '22 MAR 2021',
    kind: 'photo',
    source: 'Instagram',
    sourceUrl: 'https://www.instagram.com/leduy.py/p/CMtaLHVDN2cl0v4RWXFiLWn7GQTHZRr4IM7vGs0/',
    image: '/images/life/instagram-leaf-portrait-2021.jpg',
    imageAlt: 'Black-and-white portrait of Duy holding a leaf',
    title: { en: 'A leaf in the frame', vi: 'Một chiếc lá trong khung hình' },
    summary: {
      en: 'A black-and-white portrait, with a leaf held up to the light.',
      vi: 'Một bức chân dung đen trắng, với chiếc lá giơ lên trước ánh sáng.',
    },
  },
  {
    id: 'outside',
    date: '2021-02-03',
    displayDate: '03 FEB 2021',
    kind: 'photo',
    source: 'Instagram',
    sourceUrl: 'https://www.instagram.com/leduy.py/p/CK1m5CLnLvMHktTs96YV-gpTJeBhZy-A8J-WIc0/',
    image: '/images/life/instagram-outdoors-2021.jpg',
    imageAlt: 'Duy sitting by the water with mountains in the distance',
    title: { en: 'A day outside', vi: 'Một ngày ở ngoài trời' },
    summary: {
      en: 'A moment beside the water, with mountains beyond the shore.',
      vi: 'Một khoảnh khắc bên mặt nước, với núi ở phía xa.',
    },
  },
]

export type LifeHighlight = {
  id: string
  date: string
  source: 'Facebook' | 'Instagram'
  sourceUrl: string
  video?: string
  poster: string
  title: {en: string; vi: string}
  collection?: string
  audio?: 'original' | 'silent' | 'unavailable'
  width?: number
  height?: number
}

/** Selected highlights and scenery archive, stored locally without autoplay. */
export const lifeHighlights: LifeHighlight[] = [
  {
    id: 'fb-laptop-2023', date: '2023', source: 'Facebook',
    sourceUrl: 'https://www.facebook.com/photo.php?fbid=1823820731353212',
    poster: '/images/life/facebook-laptop-2023.jpg',
    title: {en: 'At the laptop, 2023', vi: 'Bên laptop, 2023'},
    collection: 'Story highlight', audio: 'unavailable', width: 1368, height: 1824,
  },
  {
    "id": "fb-camera-2026",
    "date": "2026-10-03",
    "source": "Facebook",
    "sourceUrl": "https://www.facebook.com/stories/2285337778144852/UzpfSVNDOjEwODA0NTQwMjQ4ODI2MTU=?view_single=false",
    "video": "/videos/life/facebook-camera-2026.mp4",
    "poster": "/images/life/facebook-camera-2026.jpg",
    "title": {
      "en": "Camera on",
      "vi": "Bật máy quay"
    },
    "collection": "Story",
    "audio": "original",
    "width": 720,
    "height": 1280
  },
  {
    "id": "ig-sunset-2023",
    "date": "2023-08-08",
    "source": "Instagram",
    "sourceUrl": "https://www.instagram.com/stories/highlights/18053458963681358/",
    "poster": "/images/life/archive/instagram-2023-08-08-sunset-cover.jpg",
    "title": {
      "en": "Sunset by the sea",
      "vi": "Hoàng hôn bên biển"
    },
    "collection": "##",
    "audio": "original",
    "width": 720,
    "height": 1280,
    "video": "/videos/life/archive/instagram-2023-08-08-sunset.mp4"
  },
  {
    "id": "ig-film-2023",
    "date": "2023-04-18",
    "source": "Instagram",
    "sourceUrl": "https://www.instagram.com/stories/highlights/17997459247819270/",
    "poster": "/images/life/archive/instagram-2023-04-18-photography-cover.jpg",
    "title": {
      "en": "Behind the camera",
      "vi": "Chụp ảnh ngoài trời bằng Canon"
    },
    "collection": "##antianticode",
    "audio": "original",
    "width": 720,
    "height": 1280,
    "video": "/videos/life/archive/instagram-2023-04-18-photography.mp4"
  },
  {
    "id": "ig-2023-04-16",
    "date": "2023-04-16",
    "source": "Instagram",
    "sourceUrl": "https://www.instagram.com/stories/highlights/17997459247819270/",
    "poster": "/images/life/archive/instagram-2023-04-16-waterside-cover.jpg",
    "title": {
      "en": "By the water",
      "vi": "Quay lưng bên mặt nước, đen trắng"
    },
    "collection": "##antianticode",
    "audio": "silent",
    "width": 720,
    "height": 1280,
    "video": "/videos/life/archive/instagram-2023-04-16-waterside.mp4"
  },
  {
    "id": "ig-camera-2023",
    "date": "2023-04-15",
    "source": "Instagram",
    "sourceUrl": "https://www.instagram.com/stories/highlights/17997459247819270/",
    "poster": "/images/life/archive/instagram-2023-04-15-canon-cover.jpg",
    "title": {
      "en": "Behind the Canon camera",
      "vi": "Chân dung Canon đen trắng"
    },
    "collection": "##antianticode",
    "audio": "original",
    "width": 720,
    "height": 1280,
    "video": "/videos/life/archive/instagram-2023-04-15-canon.mp4"
  },
  {
    "id": "ig-desk-2023",
    "date": "2023-03-18",
    "source": "Instagram",
    "sourceUrl": "https://www.instagram.com/stories/highlights/17963331088933710/",
    "poster": "/images/life/archive/instagram-2023-03-18-desk-cover.jpg",
    "title": {
      "en": "End of the day",
      "vi": "Bàn làm việc lúc cuối ngày"
    },
    "collection": "#my_uni",
    "audio": "original",
    "width": 720,
    "height": 1280,
    "video": "/videos/life/archive/instagram-2023-03-18-desk.mp4"
  },
  {
    "id": "ig-2023-02-25",
    "date": "2023-02-25",
    "source": "Instagram",
    "sourceUrl": "https://www.instagram.com/stories/highlights/17963331088933710/",
    "poster": "/images/life/archive/instagram-2023-02-25-university.jpg",
    "title": {
      "en": "Campus under a blue sky",
      "vi": "Toà nhà ở trường dưới trời xanh"
    },
    "collection": "#my_uni",
    "audio": "unavailable",
    "width": 480,
    "height": 852
  },
  {
    "id": "ig-architecture-2023",
    "date": "2023-01-07",
    "source": "Instagram",
    "sourceUrl": "https://www.instagram.com/stories/highlights/17988188236725595/",
    "poster": "/images/life/archive/instagram-2023-01-07-architecture-cover.jpg",
    "title": {
      "en": "Looking up",
      "vi": "Cầu thang gỗ, mái kính ở quán cà phê"
    },
    "collection": "#=life",
    "audio": "original",
    "width": 720,
    "height": 1280,
    "video": "/videos/life/archive/instagram-2023-01-07-architecture.mp4"
  },
  {
    "id": "ig-city-2022",
    "date": "2022-12-13",
    "source": "Instagram",
    "sourceUrl": "https://www.instagram.com/stories/highlights/17988188236725595/",
    "poster": "/images/life/archive/instagram-2022-12-13-mirror-city-cover.jpg",
    "title": {
      "en": "Mirror to city",
      "vi": "Ảnh gương áo đen, rồi góc nhìn thành phố"
    },
    "collection": "#=life",
    "audio": "original",
    "width": 720,
    "height": 1280,
    "video": "/videos/life/archive/instagram-2022-12-13-mirror-city.mp4"
  },
  {
    "id": "ig-scenery-2024-01-18",
    "date": "2024-01-18",
    "source": "Instagram",
    "sourceUrl": "https://www.instagram.com/stories/archive/18408751735005356/",
    "video": "/videos/life/archive/instagram-2024-01-18-campus.mp4",
    "poster": "/images/life/archive/instagram-2024-01-18-campus-cover.jpg",
    "title": {
      "en": "Campus days",
      "vi": "Những ngày cuối ở trường"
    },
    "collection": "Story archive",
    "audio": "original",
    "width": 360,
    "height": 640
  },
  {
    "id": "ig-scenery-2024-04-13",
    "date": "2024-04-13",
    "source": "Instagram",
    "sourceUrl": "https://www.instagram.com/stories/archive/18231232069259463/",
    "video": "/videos/life/archive/instagram-2024-04-13-sunset-kites.mp4",
    "poster": "/images/life/archive/instagram-2024-04-13-sunset-kites-cover.jpg",
    "title": {
      "en": "Kites over the city",
      "vi": "Diều và hoàng hôn thành phố"
    },
    "collection": "Story archive",
    "audio": "original",
    "width": 360,
    "height": 640
  }
]
