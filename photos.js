'use strict';

const samples = [
  {
    "id": "sample-1",
    "source": "assets/IMG_8468.jpg",
    "label": "Waterfront skyline"
  },
  {
    "id": "sample-2",
    "source": "assets/16a3eb999i7631219c63f4fde53db550.jpg",
    "label": "A tree-lined street"
  },
  {
    "id": "sample-3",
    "source": "assets/74065462dr2bbbe680878375e999cafd.jpg",
    "label": "Playground figures"
  },
  {
    "id": "sample-4",
    "source": "assets/IMG_7902.jpg",
    "label": "A room with a window"
  },
  {
    "id": "sample-5",
    "source": "assets/b502a2486t667a3665d6aa1919284932.jpg",
    "label": "A house under blossoms"
  },
  {
    "id": "sample-6",
    "source": "assets/fda9d7788g6c36f5fd3e53c61ad1ba07.jpg",
    "label": "The coast at dusk"
  },
  {
    "id": "sample-7",
    "source": "assets/85ff66d3bt01c87f70f4566b62c5aaa5.jpg",
    "label": "Blossoms in front of an apartment building"
  },
  {
    "id": "sample-8",
    "source": "assets/IMG_8724.jpg",
    "label": "A narrow street"
  },
  {
    "id": "sample-9",
    "source": "assets/IMG_9981.jpg",
    "label": "Clothes and objects in a doorway"
  },
  {
    "id": "sample-10",
    "source": "assets/4d7029583p39d0093786329379476026.jpg",
    "label": "Apartment buildings at sunset"
  },
  {
    "id": "sample-11",
    "source": "assets/caaff0140ge2d06337ae3bc4188e0787.jpg",
    "label": "A gathering in the grass"
  },
  {
    "id": "sample-12",
    "source": "assets/cde7e0e9bj90a8a67d9bbab58d6b45f2.jpg",
    "label": "A table under a tree"
  },
  {
    "id": "sample-13",
    "source": "assets/4f4d7ad0ep37c616b83a6eb727e5b2e6.jpg",
    "label": "Photographs on a wall"
  },
  {
    "id": "sample-4f7ea1130n47ca21fdbc3a9ea1b2fcea",
    "source": "assets/4f7ea1130n47ca21fdbc3a9ea1b2fcea.jpg",
    "label": "Sunlight on a balcony"
  },
  {
    "id": "sample-679ce406cu98b64c5637ca7eae68c0f2",
    "source": "assets/679ce406cu98b64c5637ca7eae68c0f2.jpg",
    "label": "A shaded courtyard with a stone table"
  },
  {
    "id": "sample-73dfd4d86r2bd18c0d97ad14959460e0",
    "source": "assets/73dfd4d86r2bd18c0d97ad14959460e0.jpg",
    "label": "A walkway beneath a vine canopy"
  },
  {
    "id": "sample-8b636b3cdscf1fc7cde4b80aafea5b8f",
    "source": "assets/8b636b3cdscf1fc7cde4b80aafea5b8f.jpg",
    "label": "A door covered with pictures"
  },
  {
    "id": "sample-IMG_0091",
    "source": "assets/IMG_0091.jpg",
    "label": "Trees in a sunlit park"
  },
  {
    "id": "sample-IMG_7184",
    "source": "assets/IMG_7184.jpg",
    "label": "Pigeons in a paved square"
  },
  {
    "id": "sample-IMG_7264",
    "source": "assets/IMG_7264.jpg",
    "label": "A view from a blue cart"
  },
  {
    "id": "sample-IMG_8075",
    "source": "assets/IMG_8075.jpg",
    "label": "Flags outside a building at night"
  },
  {
    "id": "sample-b40d8d978sed6349499165ad6f6e0ed0",
    "source": "assets/b40d8d978sed6349499165ad6f6e0ed0.jpg",
    "label": "A tree beside an orange building"
  },
  {
    "id": "sample-badd36700qf985899be989408367d791",
    "source": "assets/badd36700qf985899be989408367d791.jpg",
    "label": "Reflections in water beneath trees"
  },
  {
    "id": "sample-d46a5dce2s3d436ab1f1c534fa7af130",
    "source": "assets/d46a5dce2s3d436ab1f1c534fa7af130.jpg",
    "label": "A street beside a brick building"
  },
  {
    "id": "sample-e2ab59a6agd594b8190329e362e199bf",
    "source": "assets/e2ab59a6agd594b8190329e362e199bf.jpg",
    "label": "Pictures on white wardrobe doors"
  },
  {
    "id": "sample-IMG_0558",
    "source": "assets/IMG_0558.jpg",
    "label": "The sea seen through a dark window"
  },
  {
    "id": "sample-IMG_0574",
    "source": "assets/IMG_0574.jpg",
    "label": "A crosswalk beside low buildings"
  },
  {
    "id": "sample-IMG_0711",
    "source": "assets/IMG_0711.jpg",
    "label": "The sea framed by trees"
  },
  {
    "id": "sample-IMG_0781",
    "source": "assets/IMG_0781.jpg",
    "label": "A round building beyond a lawn"
  },
  {
    "id": "sample-IMG_1528",
    "source": "assets/IMG_1528.jpg",
    "label": "A wooden window beside a narrow courtyard"
  },
  {
    "id": "sample-IMG_4742",
    "source": "assets/IMG_4742.jpg",
    "label": "A bathtub and plants beside a curtained window"
  },
  {
    "id": "sample-IMG_7092",
    "source": "assets/IMG_7092.jpg",
    "label": "Sunlight on a tall building seen through a window"
  },
  {
    "id": "sample-IMG_7300",
    "source": "assets/IMG_7300.jpg",
    "label": "Light through a wooden window"
  },
  {
    "id": "sample-IMG_7463",
    "source": "assets/IMG_7463.jpg",
    "label": "City buildings at dusk seen through glass"
  },
  {
    "id": "sample-IMG_7767",
    "source": "assets/IMG_7767.jpg",
    "label": "An empty street beside a brick facade"
  },
  {
    "id": "sample-IMG_7884",
    "source": "assets/IMG_7884.jpg",
    "label": "A bridge through a rain-covered window"
  },
  {
    "id": "sample-IMG_8174",
    "source": "assets/IMG_8174.jpg",
    "label": "A wet crosswalk at night"
  },
  {
    "id": "sample-IMG_8352",
    "source": "assets/IMG_8352.jpg",
    "label": "Rows of illuminated windows at night"
  }
];
