!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Microsoft Installer"
  !define MUI_WELCOMEPAGE_TEXT "Pac-Man spelletje voor Jacky van Pieter"
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW PacManWelcomeShow
  !insertmacro MUI_PAGE_WELCOME

  Function PacManWelcomeShow
    # Enlarge the main title, keep the subtitle smaller, and center both lines.
    System::Call "user32::GetWindowLong(p $mui.WelcomePage.Title, i -16) i .r0"
    IntOp $0 $0 & 0xFFFFFFFC
    IntOp $0 $0 | 1
    System::Call "user32::SetWindowLong(p $mui.WelcomePage.Title, i -16, i r0)"
    System::Call "user32::GetWindowLong(p $mui.WelcomePage.Text, i -16) i .r0"
    IntOp $0 $0 & 0xFFFFFFFC
    IntOp $0 $0 | 1
    System::Call "user32::SetWindowLong(p $mui.WelcomePage.Text, i -16, i r0)"

    CreateFont $9 "$(^Font)" "18" "700"
    SendMessage $mui.WelcomePage.Title ${WM_SETFONT} $9 1
    Call PacManLayoutWelcomePage

    System::Call "user32::InvalidateRect(p $mui.WelcomePage, p 0, i 1)"
  FunctionEnd

  Function PacManLayoutWelcomePage
    Push $0
    Push $1
    Push $2
    Push $3
    Push $4
    Push $5
    Push $6
    Push $7
    Push $8
    Push $9

    # Use one margin on every side so the image, title, and subtitle stay inset and on the page.
    StrCpy $9 20

    System::Call "*(i, i, i, i) p .r0"
    System::Call "user32::GetClientRect(p $mui.WelcomePage, p r0)"
    System::Call "*$0(i .r1, i .r2, i .r3, i .r4)"
    System::Free $0

    IntOp $5 $4 - $9
    IntOp $5 $5 - $9
    IntOp $6 $5 * 164
    IntOp $6 $6 / 314

    System::Call "user32::SetWindowPos(p $mui.WelcomePage.Image, p 0, i r9, i r9, i r6, i r5, i 4)"

    IntOp $7 $9 + $6
    IntOp $7 $7 + $9
    IntOp $8 $3 - $7
    IntOp $8 $8 - $9

    IntOp $1 $9 + 44
    System::Call "user32::SetWindowPos(p $mui.WelcomePage.Title, p 0, i r7, i r9, i r8, i 44, i 4)"

    IntOp $2 $4 - $1
    IntOp $2 $2 - $9
    System::Call "user32::SetWindowPos(p $mui.WelcomePage.Text, p 0, i r7, i r1, i r8, i r2, i 4)"

    Pop $9
    Pop $8
    Pop $7
    Pop $6
    Pop $5
    Pop $4
    Pop $3
    Pop $2
    Pop $1
    Pop $0
  FunctionEnd
!macroend
