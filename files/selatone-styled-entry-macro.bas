Attribute VB_Name = "SelaToneStyledEntry"
Option Explicit

Public Sub SaveStyledTransaction()
    Dim kind As String, category As String, branch As String, receipt As String
    Dim paid As Double, qty As Double, price As Double, discount As Double, total As Double
    Dim dt As Variant, choices As Range, targetRow As Long, r As Long
    Dim newId As String, seq As Long, candidate As String
    kind = Trim$(CStr(Entry.Range("A8").Value))
    category = Trim$(CStr(Entry.Range("E8").Value))
    branch = Trim$(CStr(Entry.Range("I8").Value))
    dt = Entry.Range("M8").Value
    receipt = Trim$(CStr(Entry.Range("O19").Value))
    If kind = CStr(Lists.Range("B1").Value) Then
        Set choices = Lists.Range("C1:C5")
    ElseIf kind = CStr(Lists.Range("B2").Value) Then
        Set choices = Lists.Range("D1:D5")
    Else
        MsgBox "Choose a transaction type.", vbExclamation: Exit Sub
    End If
    If Len(category) = 0 Then MsgBox "Choose a category.", vbExclamation: Exit Sub
    If IsError(Application.Match(category, choices, 0)) Then MsgBox "Choose a category matching the transaction type.", vbExclamation: Exit Sub
    If Len(branch) = 0 Then MsgBox "Choose a branch.", vbExclamation: Exit Sub
    If IsError(Application.Match(branch, Lists.Range("A2:A6"), 0)) Then MsgBox "Choose a valid branch.", vbExclamation: Exit Sub
    If Len(CStr(dt)) = 0 Or Not IsDate(dt) Then MsgBox "Enter a valid date.", vbExclamation: Exit Sub
    If CDate(dt) < DateSerial(2000, 1, 1) Or CDate(dt) > DateSerial(2100, 12, 31) Then MsgBox "Date must be between 2000 and 2100.", vbExclamation: Exit Sub
    If Not IsNumeric(Entry.Range("C19").Value) Then MsgBox "Enter the actual amount paid.", vbExclamation: Exit Sub
    paid = CDbl(Entry.Range("C19").Value)
    If paid <= 0 Then MsgBox "The amount paid must be greater than zero.", vbExclamation: Exit Sub
    If kind = CStr(Lists.Range("B1").Value) Then
        If Not IsNumeric(Entry.Range("C13").Value) Or Not IsNumeric(Entry.Range("C15").Value) Then MsgBox "Enter quantity and unit price for income.", vbExclamation: Exit Sub
        qty = CDbl(Entry.Range("C13").Value): price = CDbl(Entry.Range("C15").Value)
        If qty <= 0 Or price <= 0 Then MsgBox "Quantity and unit price must be positive.", vbExclamation: Exit Sub
        If Len(CStr(Entry.Range("C17").Value)) > 0 Then
            If Not IsNumeric(Entry.Range("C17").Value) Then MsgBox "Enter a valid discount.", vbExclamation: Exit Sub
            discount = CDbl(Entry.Range("C17").Value)
        End If
        total = qty * price
        If discount < 0 Or discount > total Then MsgBox "Discount must be between zero and the total.", vbExclamation: Exit Sub
        If paid > total - discount Then MsgBox "Amount paid exceeds the total after discount.", vbExclamation: Exit Sub
    End If
    For r = 6 To 1005
        If Len(receipt) > 0 Then
            If StrComp(Trim$(CStr(Transactions.Cells(r, 7).Value)), receipt, vbTextCompare) = 0 Then
                MsgBox "This receipt number already exists. Check the transaction list.", vbExclamation: Exit Sub
            End If
        End If
        If targetRow = 0 And Application.WorksheetFunction.CountA(Transactions.Range("A" & r & ":V" & r)) = 0 Then targetRow = r
    Next r
    If targetRow = 0 Then MsgBox "The transaction list is full (1000 rows).", vbExclamation: Exit Sub
    newId = Format$(Now, "yyyymmdd-hhnnss")
    candidate = newId: seq = 1
    Do While Application.WorksheetFunction.CountIf(Transactions.Range("H6:H1005"), candidate) > 0
        candidate = newId & "-" & CStr(seq): seq = seq + 1
    Loop
    With Transactions
        .Cells(targetRow, 1).Value = kind
        .Cells(targetRow, 2).Value = category
        .Cells(targetRow, 3).Value = paid
        .Cells(targetRow, 4).Value = CDate(dt)
        .Cells(targetRow, 5).Value = branch
        .Cells(targetRow, 6).NumberFormat = "@": .Cells(targetRow, 6).Value = CStr(Entry.Range("M22").Value)
        .Cells(targetRow, 7).NumberFormat = "@": .Cells(targetRow, 7).Value = receipt
        .Cells(targetRow, 8).NumberFormat = "@": .Cells(targetRow, 8).Value = candidate
        .Cells(targetRow, 9).NumberFormat = "@": .Cells(targetRow, 9).Value = CStr(Entry.Range("O13").Value)
        .Cells(targetRow, 10).NumberFormat = "@": .Cells(targetRow, 10).Value = CStr(Entry.Range("O15").Text)
        .Cells(targetRow, 11).NumberFormat = "@": .Cells(targetRow, 11).Value = CStr(Entry.Range("I13").Value)
        .Cells(targetRow, 12).NumberFormat = "@": .Cells(targetRow, 12).Value = CStr(Entry.Range("I15").Value)
        If kind = CStr(Lists.Range("B1").Value) Then
            .Cells(targetRow, 13).Value = qty
            .Cells(targetRow, 14).Value = price
            .Cells(targetRow, 15).Value = total
            .Cells(targetRow, 16).Value = discount
            .Cells(targetRow, 17).Value = total - discount - paid
        End If
        .Cells(targetRow, 18).NumberFormat = "@": .Cells(targetRow, 18).Value = CStr(Entry.Range("I17").Value)
        .Cells(targetRow, 19).NumberFormat = "@": .Cells(targetRow, 19).Value = CStr(Entry.Range("O17").Value)
        .Cells(targetRow, 20).NumberFormat = "@": .Cells(targetRow, 20).Value = CStr(Entry.Range("I19").Value)
        .Cells(targetRow, 21).NumberFormat = "@": .Cells(targetRow, 21).Value = CStr(Entry.Range("I21").Value)
        .Cells(targetRow, 22).NumberFormat = "@": .Cells(targetRow, 22).Value = CStr(Entry.Range("I23").Value)
    End With
    ClearStyledForm
    Application.Calculate
    MsgBox "Transaction " & candidate & " added. Save the workbook to keep your changes.", vbInformation
End Sub

Public Sub ClearStyledForm()
    Dim target As Variant
    For Each target In Array("A8:D8", "E8:H8", "I8:L8", "M8:R8", _
        "C13:F13", "C15:F15", "C17:F17", "C19:F19", _
        "I13:L13", "I15:L15", "I17:L17", "I19:L19", "I21:L21", "I23:L23", _
        "O13:R13", "O15:R15", "O17:R17", "O19:R19", "M22:R24")
        Entry.Range(CStr(target)).ClearContents
    Next target
End Sub
