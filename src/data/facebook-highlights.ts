/** Owner-selected pinned collections. Dates require archive evidence; crossposts keep their acquisition source. */
export interface FacebookHighlightItem {
  id: string
  title: {en: string; vi: string}
  kind: 'photo' | 'video'
  archiveStatus: 'saved' | 'needs-original'
  date?: string | null
  dateEvidence?: string
  savedFrom?: 'Facebook' | 'Instagram'
  image?: string
  video?: string
  width?: number
  height?: number
  audio?: 'original' | 'silent' | 'unavailable'
}
export const facebookHighlightCollections: {id: string; title: string; sourceUrl: string; observedAt: string; items: FacebookHighlightItem[]}[] = [
  {
    "id": "bao",
    "title": "Báo",
    "sourceUrl": "https://www.facebook.com/stories/482646514002995/?source=profile_highlight",
    "observedAt": "2026-10-04",
    "items": [
      {
        "id": "fb-bao-1",
        "title": {
          "en": "Black puppy, green collar",
          "vi": "Chú cún với vòng cổ xanh"
        },
        "kind": "photo",
        "archiveStatus": "saved",
        "image": "/images/life/archive/facebook-highlight-puppy.jpg",
        "date": null,
        "dateEvidence": "Exact date not yet exposed",
        "savedFrom": "Facebook",
        "width": 768,
        "height": 1024,
        "audio": "silent"
      },
      {
        "id": "fb-bao-2",
        "title": {
          "en": "A dog in the pine grove",
          "vi": "Gặp chú chó giữa rừng thông"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": "2023-03-11",
        "dateEvidence": "Archive UI date and visual match",
        "savedFrom": "Instagram",
        "width": 640,
        "height": 1136,
        "image": "/images/life/archive/instagram-2023-03-11-pine-forest.jpg",
        "audio": "unavailable"
      },
      {
        "id": "fb-bao-3",
        "title": {
          "en": "Behind the Canon camera",
          "vi": "Sau chiếc máy ảnh Canon"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": "2023-04-15",
        "dateEvidence": "Archive UI date and visual match",
        "savedFrom": "Instagram",
        "width": 720,
        "height": 1280,
        "video": "/videos/life/archive/instagram-2023-04-15-canon.mp4",
        "image": "/images/life/archive/instagram-2023-04-15-canon-cover.jpg",
        "audio": "original"
      },
      {
        "id": "fb-bao-4",
        "title": {
          "en": "By the water, in black and white",
          "vi": "Bên mặt nước, trong khung hình đen trắng"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": "2023-04-16",
        "dateEvidence": "Archive UI date and visual match",
        "savedFrom": "Instagram",
        "width": 720,
        "height": 1280,
        "video": "/videos/life/archive/instagram-2023-04-16-waterside.mp4",
        "image": "/images/life/archive/instagram-2023-04-16-waterside-cover.jpg",
        "audio": "silent"
      },
      {
        "id": "fb-bao-5",
        "title": {
          "en": "A Bách Khoa graduation day",
          "vi": "Một ngày lễ tốt nghiệp ở Bách Khoa"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": "2023-04-22",
        "dateEvidence": "Archive UI date and visual match",
        "savedFrom": "Instagram",
        "width": 720,
        "height": 1280,
        "video": "/videos/life/archive/instagram-2023-04-22-graduation-visit.mp4",
        "image": "/images/life/archive/instagram-2023-04-22-graduation-visit-cover.jpg",
        "audio": "original"
      },
      {
        "id": "fb-bao-6",
        "title": {
          "en": "At the cinema",
          "vi": "Một buổi đi xem phim"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": "2023-05-20",
        "dateEvidence": "Archive UI date and visual match",
        "savedFrom": "Instagram",
        "width": 720,
        "height": 1280,
        "video": "/videos/life/archive/instagram-2023-05-20-cinema.mp4",
        "image": "/images/life/archive/instagram-2023-05-20-cinema-cover.jpg",
        "audio": "original"
      },
      {
        "id": "fb-bao-7",
        "title": {
          "en": "Vacation with friends",
          "vi": "Đi chơi cùng bạn bè"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": "2023-07-14",
        "dateEvidence": "Archive UI date and visual match",
        "savedFrom": "Instagram",
        "width": 720,
        "height": 1280,
        "video": "/videos/life/archive/instagram-2023-07-14-vacation.mp4",
        "image": "/images/life/archive/instagram-2023-07-14-vacation-cover.jpg",
        "audio": "original"
      },
      {
        "id": "fb-bao-8",
        "title": {
          "en": "Sunset by the sea",
          "vi": "Hoàng hôn bên biển"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": "2023-08-08",
        "dateEvidence": "Archive UI date and visual match",
        "savedFrom": "Instagram",
        "width": 720,
        "height": 1280,
        "video": "/videos/life/archive/instagram-2023-08-08-sunset.mp4",
        "image": "/images/life/archive/instagram-2023-08-08-sunset-cover.jpg",
        "audio": "original"
      }
    ]
  },
  {
    "id": "myday",
    "title": "#myday",
    "sourceUrl": "https://www.facebook.com/stories/528709605845278/?source=profile_highlight",
    "observedAt": "2026-10-04",
    "items": [
      {
        "id": "fb-myday-1",
        "title": {
          "en": "Volleyball on campus",
          "vi": "Bóng chuyền ở trường"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": "2022-09-23",
        "dateEvidence": "Archive UI date and visual match",
        "savedFrom": "Instagram",
        "width": 720,
        "height": 1280,
        "video": "/videos/life/archive/instagram-2022-09-23-volleyball.mp4",
        "image": "/images/life/archive/instagram-2022-09-23-volleyball-cover.jpg",
        "audio": "original"
      },
      {
        "id": "fb-myday-2",
        "title": {
          "en": "A mirror selfie",
          "vi": "Một tấm ảnh trước gương"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": null,
        "dateEvidence": "Exact date not yet exposed",
        "savedFrom": "Facebook",
        "width": 1200,
        "height": 720,
        "video": "/videos/life/archive/facebook-myday-mirror.mp4",
        "image": "/images/life/archive/facebook-myday-mirror-cover.jpg",
        "audio": "original"
      },
      {
        "id": "fb-myday-3",
        "title": {
          "en": "City after dark",
          "vi": "Thành phố về đêm"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": "2023-01-01",
        "dateEvidence": "Archive UI date and visual match",
        "savedFrom": "Instagram",
        "width": 720,
        "height": 1280,
        "video": "/videos/life/archive/instagram-2023-01-01-night-city.mp4",
        "image": "/images/life/archive/instagram-2023-01-01-night-city-cover.jpg",
        "audio": "silent"
      },
      {
        "id": "fb-myday-4",
        "title": {
          "en": "Looking up",
          "vi": "Ngước nhìn lên"
        },
        "kind": "video",
        "archiveStatus": "saved",
        "date": "2023-01-07",
        "dateEvidence": "Matching Instagram original date; Facebook highlight addition date remains unknown",
        "savedFrom": "Instagram",
        "width": 720,
        "height": 1280,
        "video": "/videos/life/archive/instagram-2023-01-07-architecture.mp4",
        "image": "/images/life/archive/instagram-2023-01-07-architecture-cover.jpg",
        "audio": "original"
      },
      {
        "id": "fb-myday-5",
        "title": {
          "en": "A sunny café afternoon",
          "vi": "Một chiều nắng ở quán cà phê"
        },
        "kind": "video",
        "archiveStatus": "needs-original",
        "date": null,
        "dateEvidence": "Exact date not yet exposed"
      }
    ]
  },
  {
    "id": "myluv",
    "title": "##myluv",
    "sourceUrl": "https://www.facebook.com/stories/1056616370129527/?source=profile_highlight",
    "observedAt": "2026-10-04",
    "items": [
      {
        "id": "fb-myluv-1",
        "title": {
          "en": "An afternoon in the stream",
          "vi": "Một buổi chiều bên dòng suối"
        },
        "kind": "photo",
        "archiveStatus": "saved",
        "image": "/images/life/archive/facebook-highlight-stream.jpg",
        "date": null,
        "dateEvidence": "Exact date not yet exposed",
        "savedFrom": "Facebook",
        "width": 768,
        "height": 1024,
        "audio": "silent"
      }
    ]
  }
]
