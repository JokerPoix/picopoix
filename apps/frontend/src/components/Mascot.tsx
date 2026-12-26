export function Mascot() {
  return (
    <g
      id="mascot"
      transform="scale(.327) translate(-554 -732)"
      fill="#100e0b"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        {/* Trame commune aux trois ombres. Les contours passent entre les points, par pas de 8. */}
        <pattern id="halftone" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="2.85" />
          <circle cx="12" cy="12" r="2.85" />
        </pattern>
        <radialGradient id="contact-shadow">
          <stop stopColor="#100e0b" stopOpacity=".55" />
          <stop offset="1" stopColor="#100e0b" stopOpacity="0" />
        </radialGradient>
        <path
          id="bean"
          d="M566 310C736 310 881 507 881 687C881 856 745 1010 584 1010C423 1010 312 839 312 648C312 460 419 310 566 310Z"
        />
        <clipPath id="bean-shadow">
          <path d="M448 368l-32 32v24h-16v24h-8v40h-8v56h-8v32h8v72h8v40l16 16h-16l24 24h-16l24 24h-16l32 32h-16l40 40h-16l88 88h16l24 24h16v8h24v8h80v-8h32v-8h24v-8h24v-16h48v128h-536v-672Z" />
        </clipPath>
      </defs>

      {/* Ombre portée et point d’appui du pied arrière. */}
      <path
        fill="url(#halftone)"
        opacity=".74"
        d="M432 1288v8h-120v8h-56v8h-40v8h-32l-24 24v16h24v8h24v8h40v8h72v8h104v8h208v-8h120v-8h56v-8h40v-8h40l28 -28l-12 -12h-24v-8h-24v-8h-40v-8h-72v-8h-104v-8Z"
      />
      <ellipse cx="305" cy="1345" rx="115" ry="16" fill="url(#contact-shadow)" />

      {/* Chaussure et jambe arrière. */}
      <path
        fill="var(--cream)"
        stroke="#100e0b"
        strokeWidth="16"
        d="M352 1058C319 1027 275 1056 212 1131C126 1235 183 1338 303 1338C445 1338 473 1207 357 1187C427 1179 431 1026 352 1058Z"
      />
      <path d="M346 1052Q306 1083 313 1113Q316 1119 319 1110Q328 1077 362 1060ZM361 1177Q334 1179 319 1148Q313 1140 315 1155Q320 1178 339 1185Q295 1191 266 1230Q263 1237 271 1232Q318 1191 364 1197Z" />
      <path d="M524 989C491 1038 433 1069 400 1074C354 1082 347 1158 399 1152C472 1144 577 1073 612 996Z" />

      {/* Bras levé et gant. */}
      <path d="M842 649C921 629 949 551 932 451L1021 454C1034 607 969 714 865 726Z" />
      <g fill="var(--cream)" stroke="#100e0b" strokeWidth="15">
        <path d="M897 400C878 445 906 474 974 476C1062 479 1074 437 1036 399Z" />
        <path d="M934 418C828 401 790 311 846 284C839 223 899 189 942 229C959 211 994 214 1015 239C1105 219 1115 426 992 425" />
      </g>
      <path d="M844 278C896 258 948 298 928 337C914 365 880 364 868 347Q865 341 872 344C932 363 938 273 850 288ZM906 290Q906 249 938 224L949 231Q925 244 919 298ZM968 335Q946 351 922 332L927 318Q943 335 965 325Z" />
      <path d="M1013 231C956 244 936 343 988 360C1013 369 1040 347 1043 317Q1043 309 1038 317C1014 371 964 353 973 299Q981 258 1023 243Z" />

      <g id="mascot-head" fill="#100e0b">
        {/* Corps et trame du côté opposé à la lumière. */}
        <use href="#bean" fill="var(--cream)" />
        <use href="#bean" fill="url(#halftone)" clipPath="url(#bean-shadow)" />
        <use href="#bean" fill="none" stroke="#100e0b" strokeWidth="18" />

        {/* Pousse. */}
        <path d="M421 371C360 298 277 415 170 359C56 287 211 103 377 217C356 74 525 8 566 124C591 193 539 260 487 290Q451 309 455 347Z" />
        <path
          fill="var(--gold)"
          d="M433 348C413 195 237 157 166 248C118 314 194 365 271 324Q376 260 433 348ZM403 242C362 92 510 42 546 121C572 194 445 191 436 295Q422 266 403 242Z"
        />
      </g>

      {/* Bras et gant arrière. */}
      <path d="M110 818C33 665 187 552 349 645C403 677 392 760 334 724C236 668 151 697 194 781Z" />
      <path
        fill="var(--cream)"
        stroke="#100e0b"
        strokeWidth="15"
        d="M119 899C47 860 161 748 224 785Q238 795 240 816C309 819 353 885 304 927C306 971 280 999 246 988C235 1014 201 1013 188 992C145 1011 101 961 119 899Z"
      />
      <path d="M110 897Q124 866 148 851Q156 848 151 856Q129 889 124 918ZM247 810Q211 805 180 828Q174 835 183 833Q214 821 248 824ZM297 934Q299 909 277 876Q273 869 281 873Q304 887 311 924ZM238 993Q248 977 242 947Q241 938 248 945Q260 962 254 991ZM181 997Q178 964 184 964Q187 963 189 972L198 997Z" />

      {/* Jambe et semelle levées. */}
      <path d="M590 999C541 984 576 925 628 932C709 937 780 1013 813 1073L755 1147C720 1082 651 1020 590 999Z" />
      <path
        fill="var(--cream)"
        stroke="#100e0b"
        strokeWidth="16"
        d="M825 1052C849 907 939 839 1021 865C1114 895 1087 1013 994 1164C938 1256 889 1306 831 1281Q798 1265 789 1223C716 1201 758 1077 825 1052Z"
      />
      <path d="M820 1045Q808 1126 819 1121Q823 1120 835 1045ZM781 1224Q780 1188 794 1161Q801 1153 799 1165Q790 1201 798 1235Z" />
      <path d="M848 1267C821 1234 899 908 1017 898Q1060 895 1076 926L1074 947Q1064 909 1020 910C920 915 832 1228 848 1267Z" />
      <path
        fill="url(#halftone)"
        d="M1008 920v8h-16l-48 48h16l-32 32v24h-16v24h-8v24h-8v32h-16v40h-8v24h-8v40h-8v48h24v-8h24l40 -40h-16l56 -56h-16l40 -40h-16l40 -40h-16l32 -32h-16l24 -24h-16l24 -24h-16l16 -16v-40l-24 -24Z"
      />

      <g id="smile" fill="#100e0b">
        {/* Sourire et joues. */}
        <path d="M603 689Q603 678 613 684C657 708 733 706 769 675Q779 668 777 685C767 760 717 846 660 840C608 834 599 751 603 689Z" />
        <path
          fill="var(--gold)"
          d="M622 775C617 755 646 743 669 767Q678 775 669 758C695 744 732 786 701 812C664 845 625 812 622 775Z"
        />
      </g>
      <path
        id="cheeks"
        d="M493 693C498 651 553 630 579 668Q584 680 572 675C545 652 515 663 504 699Q497 712 493 693ZM782 640C791 604 837 605 849 640Q853 657 841 647C827 622 806 620 789 643Q781 648 782 640Z"
      />

      <g className="eyelid">
        <path id="left-lid" d="M562 630C455 515 481 350 593 429" />
        <path id="right-lid" d="M658 459C638 384 689 371 731 408" />
      </g>
      <g className="pupils">
        <path
          id="left-pupil"
          transform="translate(574 517) rotate(-24)"
          d="M-52 -23 A54 99 0 1 1 -48 42 L-7 0Z"
        />
        <path
          id="right-pupil"
          transform="translate(727 493) rotate(-26)"
          d="M-41 -21 A43 90 0 1 1 -38 39 L-7 0Z"
        />
      </g>
    </g>
  );
}
